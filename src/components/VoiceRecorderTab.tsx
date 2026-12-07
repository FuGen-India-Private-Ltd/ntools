import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  Square,
  Pause,
  Play,
  Trash2,
  Download,
  Share2,
  Edit2,
  Check,
  X,
  AudioWaveform,
  AlertCircle,
  Search,
  Star,
  Volume2,
  Sparkles,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { saveAndDownloadFile, showToast } from '../lib/fileDownloader';
import {
  checkAllStartupPermissionsNative,
  requestAudioPermissionNative,
  openAppDetailsSettingsNative,
} from '../lib/widgetSyncBridge';
import {
  loadAllVoiceRecordings,
  persistVoiceRecording,
  removeVoiceRecording,
} from '../lib/voiceRecordingsStorage';

export type RecordingCategory = 'note' | 'meeting' | 'lecture' | 'idea' | 'interview';

export interface SavedRecording {
  id: string;
  name: string;
  timestamp: string;
  durationSec: number;
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  category: RecordingCategory;
  isFavorite?: boolean;
  peaks: number[]; // 0.05 to 1.0 normalized bar heights
}

const STORAGE_KEY = 'ntools_saved_voice_recordings';

export const RECORDING_CATEGORIES: Record<
  RecordingCategory,
  { label: string; badge: string; dot: string }
> = {
  note: {
    label: 'Note',
    badge: 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-black/10 dark:border-white/15',
    dot: 'bg-slate-400 dark:bg-slate-400',
  },
  meeting: {
    label: 'Meeting',
    badge: 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-black/10 dark:border-white/15',
    dot: 'bg-slate-400 dark:bg-slate-400',
  },
  lecture: {
    label: 'Lecture',
    badge: 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-black/10 dark:border-white/15',
    dot: 'bg-slate-400 dark:bg-slate-400',
  },
  idea: {
    label: 'Idea',
    badge: 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-black/10 dark:border-white/15',
    dot: 'bg-slate-400 dark:bg-slate-400',
  },
  interview: {
    label: 'Interview',
    badge: 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-black/10 dark:border-white/15',
    dot: 'bg-slate-400 dark:bg-slate-400',
  },
};

const PLAYBACK_SPEEDS = [0.75, 1.0, 1.25, 1.5, 2.0];

export function VoiceRecorderTab({ isActive = true }: { isActive?: boolean }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [currentDecibels, setCurrentDecibels] = useState<number>(-60);
  const [selectedCategory, setSelectedCategory] = useState<RecordingCategory>('note');

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | RecordingCategory>('all');
  const [filterFavorites, setFilterFavorites] = useState(false);

  // Playback state
  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [micPermissionError, setMicPermissionError] = useState<string | null>(null);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Recordings list
  const [recordings, setRecordings] = useState<SavedRecording[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const idleAnimRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const playbackRafRef = useRef<number | null>(null);
  const livePeaksRef = useRef<number[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingSecondsRef = useRef<number>(0);
  const lastPeakSampleTimeRef = useRef<number>(0);
  const smoothedHeightsRef = useRef<number[]>(new Array(44).fill(0));

  // Helper to generate representative waveform peaks
  function generatePseudoPeaks(seed = 1): number[] {
    const peaks: number[] = [];
    for (let i = 0; i < 36; i++) {
      const sinVal = Math.sin((i + seed) * 0.45);
      const cosVal = Math.cos((i + seed * 2) * 0.7);
      const val = 0.2 + Math.abs(sinVal * 0.5 + cosVal * 0.3);
      peaks.push(Math.max(0.12, Math.min(0.95, Number(val.toFixed(2)))));
    }
    return peaks;
  }

  // Load from persistent IndexedDB storage (and migrate legacy localStorage) on mount
  useEffect(() => {
    let active = true;
    loadAllVoiceRecordings().then((loaded) => {
      if (active) {
        setRecordings(
          loaded.map((item: any, idx: number) => ({
            ...item,
            category: item.category || 'note',
            isFavorite: !!item.isFavorite,
            peaks: item.peaks && item.peaks.length > 0 ? item.peaks : generatePseudoPeaks(idx + 1),
          }))
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // 60fps Audio Playback Listeners & Seeker Bar RAF loop
  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return;

    const stopPlaybackLoop = () => {
      if (playbackRafRef.current) {
        cancelAnimationFrame(playbackRafRef.current);
        playbackRafRef.current = null;
      }
    };

    let lastPlaybackUpdate = 0;
    const loop = () => {
      if (audio && !audio.paused && !audio.ended) {
        const now = performance.now();
        if (now - lastPlaybackUpdate >= 32) {
          lastPlaybackUpdate = now;
          setPlaybackTime(audio.currentTime);
        }
        playbackRafRef.current = requestAnimationFrame(loop);
      } else {
        stopPlaybackLoop();
      }
    };

    const onPlay = () => {
      stopPlaybackLoop();
      setPlaybackTime(audio.currentTime);
      playbackRafRef.current = requestAnimationFrame(loop);
    };

    const onPause = () => {
      stopPlaybackLoop();
      setPlaybackTime(audio.currentTime);
    };

    const onTimeUpdate = () => {
      setPlaybackTime(audio.currentTime);
    };

    const onEnded = () => {
      stopPlaybackLoop();
      setActivePlayingId(null);
      setPlaybackTime(0);
    };

    const onMetadata = () => {
      if (audio && isFinite(audio.duration) && audio.duration > 0 && activePlayingId) {
        const accurateSecs = Math.round(audio.duration);
        if (accurateSecs > 0) {
          setRecordings((prev) =>
            prev.map((r) => {
              if (r.id === activePlayingId && (r.durationSec <= 1 || Math.abs(r.durationSec - accurateSecs) > 1)) {
                const fixed = { ...r, durationSec: accurateSecs };
                persistVoiceRecording(fixed);
                return fixed;
              }
              return r;
            })
          );
        }
      }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('loadedmetadata', onMetadata);
    audio.addEventListener('durationchange', onMetadata);

    if (!audio.paused && !audio.ended && activePlayingId) {
      onPlay();
    }

    return () => {
      stopPlaybackLoop();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('loadedmetadata', onMetadata);
      audio.removeEventListener('durationchange', onMetadata);
    };
  }, [activePlayingId]);

  // Permissions updated listener from Android native bridge
  useEffect(() => {
    const onPermsUpdated = () => {
      setMicPermissionError(null);
    };
    window.addEventListener('permissions-updated', onPermsUpdated);
    return () => window.removeEventListener('permissions-updated', onPermsUpdated);
  }, []);

  // Pause audio playback when tab becomes inactive
  useEffect(() => {
    if (!isActive && audioElementRef.current && !audioElementRef.current.paused) {
      audioElementRef.current.pause();
      setActivePlayingId(null);
    }
  }, [isActive]);

  // Unmount cleanup: release microphone hardware tracks, close audio context, and clear timers
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch (_) {}
      }
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (idleAnimRef.current) cancelAnimationFrame(idleAnimRef.current);
      if (playbackRafRef.current) cancelAnimationFrame(playbackRafRef.current);
    };
  }, []);

  // Cycle playback speed
  const handleCycleSpeed = () => {
    const currentIndex = PLAYBACK_SPEEDS.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % PLAYBACK_SPEEDS.length;
    const nextSpeed = PLAYBACK_SPEEDS[nextIndex];
    setPlaybackSpeed(nextSpeed);
    if (audioElementRef.current) {
      audioElementRef.current.playbackRate = nextSpeed;
    }
  };

  // Idle studio oscilloscope graph renderer
  const startIdleVisualizer = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (idleAnimRef.current) cancelAnimationFrame(idleAnimRef.current);
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let offset = 0;
    const renderIdle = () => {
      offset += 0.02;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr))) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const width = canvas.width;
      const height = canvas.height;
      if (width === 0 || height === 0) {
        idleAnimRef.current = requestAnimationFrame(renderIdle);
        return;
      }
      const centerY = height / 2;
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains('dark');

      // Subtle center datum line
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, centerY - 0.5 * dpr, width, 1 * dpr);

      // Resting studio audio wave bars (no dancing string line)
      const numBars = 42;
      const barSpacing = 2.5 * dpr;
      const barWidth = Math.max(3.5, (width - (numBars - 1) * barSpacing) / numBars);
      for (let i = 0; i < numBars; i++) {
        const x = i * (barWidth + barSpacing);
        const wave = Math.sin(offset + i * 0.22) * 0.5 + Math.cos(offset * 0.7 + i * 0.15) * 0.5;
        const halfHeight = Math.max(3 * dpr, (4 + Math.abs(wave) * 12) * dpr);
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(99, 102, 241, 0.28)';
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(x, centerY - halfHeight, barWidth, halfHeight * 2, [barWidth / 2]);
          ctx.fill();
        } else {
          ctx.fillRect(x, centerY - halfHeight, barWidth, halfHeight * 2);
        }
      }

      idleAnimRef.current = requestAnimationFrame(renderIdle);
    };

    renderIdle();
  };

  // High-DPI Live Visualizer Loop for active recording
  const startVisualizer = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (idleAnimRef.current) cancelAnimationFrame(idleAnimRef.current);
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const analyser = analyserRef.current;
    if (!ctx) return;

    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const freqArray = new Uint8Array(bufferLength);
    const timeArray = new Uint8Array(analyser.fftSize);

    let lastDbUpdateTime = 0;

    const render = () => {
      animationFrameRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(freqArray);
      analyser.getByteTimeDomainData(timeArray);

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr))) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const width = canvas.width;
      const height = canvas.height;
      if (width === 0 || height === 0) return;
      const centerY = height / 2;
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains('dark');

      // Compute peak voice amplitude directly from time-domain waveform
      let maxAmp = 0;
      for (let i = 0; i < timeArray.length; i++) {
        const amp = Math.abs(timeArray[i] - 128) / 128;
        if (amp > maxAmp) maxAmp = amp;
      }

      const now = performance.now();
      // Throttle decibel UI updates to 120ms so it does NOT choke React rendering at 60fps
      if (now - lastDbUpdateTime >= 120) {
        lastDbUpdateTime = now;
        const db = Math.max(-60, Math.round(20 * Math.log10(maxAmp || 0.001)));
        setCurrentDecibels(db);
      }

      // Record peak samples uniformly every ~80ms across the entire recording
      if (now - lastPeakSampleTimeRef.current >= 80) {
        lastPeakSampleTimeRef.current = now;
        livePeaksRef.current.push(Math.max(0.12, Math.min(1.0, Number((maxAmp * 1.85).toFixed(2)))));
      }

      // Draw subtle horizontal center datum
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, centerY - 0.5 * dpr, width, 1 * dpr);

      // Dynamic frequency spectrum bars: Focused across voice frequencies (80Hz - 4000Hz)
      const numBars = 42;
      const barSpacing = 2.5 * dpr;
      const barWidth = Math.max(3.5, (width - (numBars - 1) * barSpacing) / numBars);

      for (let i = 0; i < numBars; i++) {
        const binIndex = Math.min(bufferLength - 1, Math.max(1, Math.floor(Math.pow(i / numBars, 1.3) * 45)));
        const rawValue = freqArray[binIndex] || 0;
        const normalized = Math.max(rawValue / 255, maxAmp * 0.35);
        // Large punchy scaling responding directly to human voice (up to ~90% canvas height)
        const targetHalfHeight = Math.max(3.5 * dpr, Math.pow(normalized, 1.05) * (height * 0.46));
        smoothedHeightsRef.current[i] = (smoothedHeightsRef.current[i] || 0) + (targetHalfHeight - (smoothedHeightsRef.current[i] || 0)) * 0.40;
        const halfHeight = smoothedHeightsRef.current[i];
        const x = i * (barWidth + barSpacing);
        const y = centerY - halfHeight;
        const fullHeight = halfHeight * 2;

        const grad = ctx.createLinearGradient(0, y, 0, y + fullHeight);
        if (isDark) {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#cbd5e1');
          grad.addColorStop(1, '#818cf8');
        } else {
          grad.addColorStop(0, '#4f46e5');
          grad.addColorStop(0.5, '#6366f1');
          grad.addColorStop(1, '#a5b4fc');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, barWidth, fullHeight, [barWidth / 2]);
        } else {
          ctx.rect(x, y, barWidth, fullHeight);
        }
        ctx.fill();
      }
    };

    render();
  };

  // Keep canvas visualizer state in sync with recording lifecycle
  useEffect(() => {
    if (isRecording && !isPaused) {
      startVisualizer();
    } else {
      startIdleVisualizer();
    }
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (idleAnimRef.current) cancelAnimationFrame(idleAnimRef.current);
    };
  }, [isRecording, isPaused]);

  // Window resize observer for canvas
  useEffect(() => {
    const handleResize = () => {
      if (isRecording && !isPaused) {
        startVisualizer();
      } else {
        startIdleVisualizer();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isRecording, isPaused]);

  const handleGrantMicPermission = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await requestAudioPermissionNative();
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermissionError(null);
      startRecording();
    } catch {
      if (Capacitor.isNativePlatform()) {
        await openAppDetailsSettingsNative();
      }
    }
  };

  const startRecording = async () => {
    setMicPermissionError(null);
    setSaveSuccessNotice(null);
    livePeaksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyserRef.current = analyser;

      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

        // Calculate accurate recorded duration using active recording seconds
        let exactRecordedDuration = Math.max(1, recordingSecondsRef.current);

        // Normalize recorded peaks to 36 bars spanning the entire duration
        let peaks: number[] = [];

        // Direct PCM audio decode for 100% accurate true duration & real audio waveform
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const decodeCtx = new AudioCtx();
            const arrayBuf = await audioBlob.arrayBuffer();
            const audioBuffer = await decodeCtx.decodeAudioData(arrayBuf);
            if (audioBuffer && isFinite(audioBuffer.duration) && audioBuffer.duration > 0) {
              exactRecordedDuration = Math.max(1, Math.round(audioBuffer.duration));
              const channel = audioBuffer.getChannelData(0);
              const totalBars = 36;
              const step = Math.floor(channel.length / totalBars);
              if (step > 0) {
                for (let b = 0; b < totalBars; b++) {
                  let peak = 0;
                  const start = b * step;
                  const end = Math.min(channel.length, (b + 1) * step);
                  for (let s = start; s < end; s += Math.max(1, Math.floor((end - start) / 32))) {
                    const sample = Math.abs(channel[s]);
                    if (sample > peak) peak = sample;
                  }
                  peaks.push(Math.max(0.12, Math.min(1.0, Number((peak * 1.8).toFixed(2)))));
                }
              }
            }
            try { decodeCtx.close(); } catch {}
          }
        } catch (e) {
          console.debug('PCM decode fallback:', e);
        }

        // Fallback to sampled live peaks if PCM decode unavailable
        if (peaks.length === 0) {
          const rawPeaks = livePeaksRef.current;
          if (rawPeaks.length === 0) {
            peaks = generatePseudoPeaks(recordings.length + 1);
          } else if (rawPeaks.length < 36) {
            for (let i = 0; i < 36; i++) {
              const rawIdx = (i / 35) * (rawPeaks.length - 1);
              const low = Math.floor(rawIdx);
              const high = Math.min(rawPeaks.length - 1, Math.ceil(rawIdx));
              const frac = rawIdx - low;
              const val = rawPeaks[low] * (1 - frac) + rawPeaks[high] * frac;
              peaks.push(Math.max(0.12, Math.min(1.0, Number(val.toFixed(2)))));
            }
          } else {
            const bucketSize = rawPeaks.length / 36;
            for (let i = 0; i < 36; i++) {
              const startIdx = Math.floor(i * bucketSize);
              const endIdx = Math.min(rawPeaks.length, Math.floor((i + 1) * bucketSize));
              let maxVal = 0.12;
              for (let j = startIdx; j < endIdx; j++) {
                if (rawPeaks[j] > maxVal) maxVal = rawPeaks[j];
              }
              peaks.push(Math.max(0.12, Math.min(1.0, Number(maxVal.toFixed(2)))));
            }
          }
        }

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          const defaultLabel =
            RECORDING_CATEGORIES[selectedCategory]?.label || 'Voice Note';
          const newRecording: SavedRecording = {
            id: `rec_${Date.now()}`,
            name: `${defaultLabel} ${recordings.length + 1}`,
            timestamp: new Date().toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
            durationSec: exactRecordedDuration,
            dataUrl: base64Audio,
            mimeType: mimeType,
            sizeBytes: audioBlob.size,
            category: selectedCategory,
            isFavorite: false,
            peaks,
          };

          persistVoiceRecording(newRecording);
          setRecordings((prev) => [newRecording, ...prev]);
          setSaveSuccessNotice(
            `Saved "${newRecording.name}".`
          );
        };

        // Stop stream tracks
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
        }
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingSeconds(0);
      recordingSecondsRef.current = 0;
      recordingStartTimeRef.current = Date.now();
      lastPeakSampleTimeRef.current = 0;

      timerIntervalRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);

      startVisualizer();
    } catch (err: any) {
      console.error('Microphone error:', err);
      setMicPermissionError(
        'Microphone permission is needed to record audio.'
      );
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerIntervalRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
      startVisualizer();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      audioChunksRef.current = [];
      recordingSecondsRef.current = 0;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      setRecordingSeconds(0);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const playRecording = (rec: SavedRecording) => {
    if (!audioElementRef.current) return;
    if (activePlayingId === rec.id) {
      audioElementRef.current.pause();
      setActivePlayingId(null);
    } else {
      audioElementRef.current.src = rec.dataUrl;
      audioElementRef.current.playbackRate = playbackSpeed;
      audioElementRef.current.play();
      setActivePlayingId(rec.id);
    }
  };

  // Interactive Waveform Seek
  const handleWaveformSeek = (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    rec: SavedRecording
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clickX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const ratio = clickX / rect.width;
    const liveAudioDur = (activePlayingId === rec.id && audioElementRef.current && isFinite(audioElementRef.current.duration) && audioElementRef.current.duration > 0)
      ? audioElementRef.current.duration
      : null;
    const effectiveDuration = (liveAudioDur && liveAudioDur > 1)
      ? liveAudioDur
      : (rec.durationSec && rec.durationSec > 1 ? rec.durationSec : (liveAudioDur || rec.durationSec || 1));
    const targetSeconds = ratio * effectiveDuration;

    if (activePlayingId === rec.id && audioElementRef.current) {
      audioElementRef.current.currentTime = targetSeconds;
      setPlaybackTime(targetSeconds);
    } else {
      if (audioElementRef.current) {
        audioElementRef.current.src = rec.dataUrl;
        audioElementRef.current.currentTime = targetSeconds;
        audioElementRef.current.playbackRate = playbackSpeed;
        audioElementRef.current.play();
        setActivePlayingId(rec.id);
        setPlaybackTime(targetSeconds);
      }
    }
  };

  const deleteRecording = (id: string) => {
    if (activePlayingId === id && audioElementRef.current) {
      audioElementRef.current.pause();
      setActivePlayingId(null);
    }
    removeVoiceRecording(id);
    setRecordings((prev) => prev.filter((r) => r.id !== id));
  };

  const toggleFavorite = (id: string) => {
    setRecordings((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, isFavorite: !r.isFavorite };
          persistVoiceRecording(updated);
          return updated;
        }
        return r;
      })
    );
  };

  const saveRename = (id: string) => {
    if (!editingName.trim()) return;
    setRecordings((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, name: editingName.trim() };
          persistVoiceRecording(updated);
          return updated;
        }
        return r;
      })
    );
    setEditingId(null);
  };

  // Helper to reliably convert dataURL to Blob without fetch() memory constraints
  const dataUrlToBlob = (dataUrl: string): Blob => {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'audio/webm';
    const byteString = atob(parts[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mime });
  };

  // Direct export to Phone Public Storage in Documents/nTools/Recordings/
  const downloadToPhoneStorage = async (rec: SavedRecording) => {
    try {
      let blob: Blob;
      try {
        blob = dataUrlToBlob(rec.dataUrl);
      } catch (_) {
        const response = await fetch(rec.dataUrl);
        blob = await response.blob();
      }
      const ext = rec.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const cleanFileName = `${rec.name.replace(/\s+/g, '_')}.${ext}`;

      await saveAndDownloadFile(
        blob,
        cleanFileName,
        rec.mimeType,
        'Recordings'
      );
    } catch (err: any) {
      console.error('Failed to export recording to phone storage:', err);
      showToast('Export Error', 'Could not save audio to phone storage', 'error');
    }
  };

  const shareRecording = async (rec: SavedRecording) => {
    try {
      let blob: Blob;
      try {
        blob = dataUrlToBlob(rec.dataUrl);
      } catch (_) {
        const response = await fetch(rec.dataUrl);
        blob = await response.blob();
      }
      const ext = rec.mimeType.includes('mp4') ? 'm4a' : 'webm';
      if (Capacitor.isNativePlatform()) {
        await saveAndDownloadFile(
          blob,
          `${rec.name.replace(/\s+/g, '_')}.${ext}`,
          rec.mimeType,
          'Recordings'
        );
      } else if (navigator.share) {
        await navigator.share({
          title: rec.name,
          text: `Voice recording: ${rec.name} (${formatSecs(rec.durationSec)})`,
        });
      } else {
        downloadToPhoneStorage(rec);
      }
    } catch (_) {
      downloadToPhoneStorage(rec);
    }
  };

  const formatSecs = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = Math.floor(totalSecs % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Filtered list of recordings
  const filteredRecordings = useMemo(() => {
    return recordings.filter((rec) => {
      if (filterCategory !== 'all' && rec.category !== filterCategory) return false;
      if (filterFavorites && !rec.isFavorite) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          rec.name.toLowerCase().includes(q) ||
          rec.timestamp.toLowerCase().includes(q) ||
          RECORDING_CATEGORIES[rec.category]?.label.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [recordings, filterCategory, filterFavorites, searchQuery]);

  return (
    <div className="space-y-4 max-w-4xl mx-auto pb-36 select-none animate-fade-in">
      {/* Hidden audio element for playback */}
      <audio ref={audioElementRef} className="hidden" />

      {/* Header Bar */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass liquid-specular shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl liquid-glass-accent text-white flex items-center justify-center shrink-0 shadow-md">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Voice Recorder
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium">
              48 kHz Audio • 100% Offline • Local Storage
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
            {recordings.length} {recordings.length === 1 ? 'Recording' : 'Recordings'}
          </span>
        </div>
      </div>

      {/* Mic Permission Error Alert */}
      {micPermissionError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-600 dark:text-rose-300 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{micPermissionError}</p>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={handleGrantMicPermission}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition active:scale-95 shadow-sm"
            >
              Grant Permission
            </button>
            <button
              type="button"
              onClick={() => openAppDetailsSettingsNative()}
              className="px-3 py-1.5 rounded-xl liquid-glass-btn text-slate-700 dark:text-slate-200 font-bold text-xs transition active:scale-95 border border-black/10 dark:border-white/10"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setMicPermissionError(null)}
              className="p-1 hover:text-rose-800 dark:hover:text-rose-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Save Success Notice */}
      {saveSuccessNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2.5 text-emerald-600 dark:text-emerald-300 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            <span className="font-semibold">{saveSuccessNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveSuccessNotice(null)}
            className="p-1 hover:text-emerald-700 text-slate-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Segmented Selector */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 px-3 rounded-2xl liquid-glass-dock border border-black/5 dark:border-white/10 max-w-sm mx-auto shadow-sm">
        {(Object.keys(RECORDING_CATEGORIES) as RecordingCategory[]).map((cat) => {
          const info = RECORDING_CATEGORIES[cat];
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              disabled={isRecording}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center gap-1 cursor-pointer shrink-0 ${
                isSelected
                  ? 'liquid-glass-accent shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
              } ${isRecording ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? 'bg-white' : info.dot}`} />
              <span>{info.label}</span>
            </button>
          );
        })}
      </div>

      {/* Studio Voice Recording Console */}
      <div className="p-6 sm:p-7 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-lg flex flex-col items-center justify-center text-center space-y-4 select-none relative overflow-hidden">
        {/* Status Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/5 dark:bg-white/10 border border-black/5 dark:border-white/10 text-xs font-semibold shadow-sm">
          {isRecording ? (
            isPaused ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-amber-600 dark:text-amber-400 font-mono font-bold tracking-wider uppercase text-[11px]">
                  PAUSED
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span className="text-rose-600 dark:text-rose-400 font-mono font-bold tracking-widest uppercase text-[11px]">
                  RECORDING {currentDecibels > -60 ? `• ${currentDecibels} dB` : ''}
                </span>
              </>
            )
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-slate-600 dark:text-slate-400 text-[11px] font-medium">
                Ready • 48 kHz
              </span>
            </>
          )}
        </div>

        {/* Digital Stopwatch Timer */}
        <div>
          <span className="text-5xl sm:text-6xl font-black font-mono tracking-tight tabular-nums text-slate-900 dark:text-white drop-shadow-sm block">
            {formatSecs(recordingSeconds)}
          </span>
        </div>

        {/* Studio Live Oscilloscope Visualizer */}
        <div className="w-full max-w-lg h-24 rounded-2xl bg-black/5 dark:bg-black/40 border border-black/5 dark:border-white/10 flex items-center justify-center overflow-hidden p-2 relative shadow-inner">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        {/* Symmetrical Studio Recording Deck */}
        <div className="pt-2 w-full max-w-xs mx-auto">
          {!isRecording ? (
            <div className="flex flex-col items-center justify-center gap-2">
              <button
                type="button"
                onClick={startRecording}
                className="w-20 h-20 rounded-full bg-gradient-to-tr from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white flex items-center justify-center shadow-xl shadow-rose-500/35 active:scale-95 transition-all cursor-pointer ring-8 ring-rose-500/15 group"
                title="Start Recording"
              >
                <Mic className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
              </button>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Tap to Record
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-around w-full">
              {/* Discard Button */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={cancelRecording}
                  className="w-16 h-16 rounded-full liquid-glass-btn text-rose-500 hover:bg-rose-500/15 border border-rose-500/30 flex items-center justify-center active:scale-90 transition cursor-pointer shadow-sm"
                  title="Discard Recording"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Discard
                </span>
              </div>

              {/* Pause / Resume Button */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className={`w-20 h-20 rounded-full flex items-center justify-center active:scale-90 transition cursor-pointer shadow-xl ${
                    isPaused
                      ? 'bg-gradient-to-tr from-rose-600 to-rose-500 text-white shadow-rose-500/35 ring-4 ring-rose-500/20'
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/35 ring-4 ring-amber-500/20'
                  }`}
                  title={isPaused ? 'Resume Recording' : 'Pause Recording'}
                >
                  {isPaused ? (
                    <Play className="w-8 h-8 fill-current ml-1 text-white" />
                  ) : (
                    <Pause className="w-8 h-8 fill-current text-white" />
                  )}
                </button>
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {isPaused ? 'Resume' : 'Pause'}
                </span>
              </div>

              {/* Save Button */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center active:scale-90 transition shadow-xl shadow-emerald-500/35 ring-4 ring-emerald-500/20 cursor-pointer"
                  title="Finish & Save Recording"
                >
                  <Check className="w-7 h-7 stroke-[3] text-white" />
                </button>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Save
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Recordings Suite */}
      <div className="space-y-3">
        {/* Search & Filter Header Bar */}
        <div className="p-4 rounded-3xl liquid-glass liquid-specular shadow-sm space-y-3">
          {/* Row 1: Search & Speed Cycle Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search recordings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl liquid-glass-input text-xs font-semibold outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleCycleSpeed}
              className="px-2.5 py-2 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1 shrink-0 text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white active:scale-95 transition"
              title="Click to cycle playback speed"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{playbackSpeed}x</span>
            </button>
          </div>

          {/* Row 2: Category Filter Chips (Wrapped cleanly, no horizontal scroll) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setFilterCategory('all');
                setFilterFavorites(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
                filterCategory === 'all' && !filterFavorites
                  ? 'liquid-glass-accent shadow-sm'
                  : 'liquid-glass-btn text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({recordings.length})
            </button>

            <button
              type="button"
              onClick={() => setFilterFavorites((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                filterFavorites
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'liquid-glass-btn text-slate-600 dark:text-slate-300'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${filterFavorites ? 'fill-current' : ''}`} />
              <span>Starred ({recordings.filter((r) => r.isFavorite).length})</span>
            </button>

            {(Object.keys(RECORDING_CATEGORIES) as RecordingCategory[]).map((cat) => {
              const info = RECORDING_CATEGORIES[cat];
              const count = recordings.filter((r) => r.category === cat).length;
              const isActive = filterCategory === cat && !filterFavorites;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFilterCategory(cat);
                    setFilterFavorites(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                    isActive
                      ? 'liquid-glass-accent shadow-sm'
                      : 'liquid-glass-btn text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-white' : info.dot}`} />
                  <span>{info.label} ({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State */}
        {filteredRecordings.length === 0 ? (
          <div className="p-8 rounded-3xl liquid-glass-card liquid-specular text-center space-y-2">
            <AudioWaveform className="w-10 h-10 text-slate-400 mx-auto opacity-40" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              No voice recordings found
            </p>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
              {recordings.length === 0
                ? 'Tap the microphone button above to start your first recording.'
                : 'Try clearing your search or category filter to view all recordings.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRecordings.map((rec) => {
              const isPlaying = activePlayingId === rec.id;
              const catInfo = RECORDING_CATEGORIES[rec.category] || RECORDING_CATEGORIES.note;
              const liveAudioDur = (isPlaying && audioElementRef.current && isFinite(audioElementRef.current.duration) && audioElementRef.current.duration > 0)
                ? audioElementRef.current.duration
                : null;
              const effectiveDuration = (liveAudioDur && liveAudioDur > 1)
                ? liveAudioDur
                : (rec.durationSec && rec.durationSec > 1 ? rec.durationSec : (liveAudioDur || rec.durationSec || 1));
              const progressPercent = isPlaying
                ? Math.min(100, Math.max(0, (playbackTime / effectiveDuration) * 100))
                : 0;

              return (
                <div
                  key={rec.id}
                  className={`p-4 sm:p-5 rounded-3xl liquid-glass-card liquid-specular border transition-all duration-200 shadow-sm space-y-3.5 ${
                    isPlaying
                      ? 'ring-2 ring-indigo-500 border-indigo-500/50 bg-indigo-500/[0.04] dark:bg-indigo-500/[0.08] shadow-md'
                      : 'border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20'
                  }`}
                >
                  {/* Row 1: Category badge + Timestamp on Left, Star on Right */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${catInfo.badge}`}>
                        {catInfo.label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {rec.timestamp}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(rec.id)}
                      className={`p-1.5 rounded-xl transition active:scale-95 ${
                        rec.isFavorite
                          ? 'text-amber-500 fill-current bg-amber-500/10'
                          : 'text-slate-400 hover:text-amber-500 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                      title={rec.isFavorite ? 'Unstar Recording' : 'Star Recording'}
                    >
                      <Star className={`w-4 h-4 ${rec.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Row 2: Play/Pause button + Title & Duration/Size info */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => playRecording(rec)}
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md transition active:scale-90 cursor-pointer ${
                        isPlaying
                          ? 'liquid-glass-accent text-white shadow-indigo-500/30 ring-2 ring-indigo-500/40'
                          : 'bg-black/5 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-black/10 dark:hover:bg-white/15 border border-black/10 dark:border-white/10'
                      }`}
                      title={isPlaying ? 'Pause Playback' : 'Play Audio'}
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      {editingId === rec.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveRename(rec.id)}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg liquid-glass-input text-slate-900 dark:text-slate-100 outline-none w-full"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => saveRename(rec.id)}
                            className="p-1 text-emerald-500 hover:text-emerald-600"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {rec.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rec.id);
                              setEditingName(rec.name);
                            }}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                            title="Rename"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-mono">{formatSecs(Math.round(effectiveDuration))}</span>
                        <span>•</span>
                        <span>{formatSize(rec.sizeBytes)}</span>
                        {isPlaying && (
                          <span className="text-indigo-600 dark:text-indigo-400 font-bold ml-1 flex items-center gap-1">
                            <Volume2 className="w-3 h-3 animate-pulse" /> Playing ({playbackSpeed}x)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Interactive Waveform Scrubber */}
                  <div className="pt-0.5">
                    <div
                      onClick={(e) => handleWaveformSeek(e, rec)}
                      onTouchStart={(e) => handleWaveformSeek(e, rec)}
                      className="w-full h-11 bg-black/5 dark:bg-black/40 rounded-xl px-2.5 py-1.5 flex items-center cursor-pointer select-none relative group overflow-hidden border border-black/5 dark:border-white/5"
                      title="Click or drag to seek in audio"
                    >
                      <div className="relative w-full h-full flex items-center">
                        {/* Playback progress backdrop fill */}
                        <div
                          className="absolute left-0 top-0 bottom-0 bg-indigo-500/20 dark:bg-indigo-500/30 rounded-lg pointer-events-none"
                          style={{
                            width: `${progressPercent}%`,
                            transition: isPlaying ? 'none' : 'width 0.15s ease-out',
                          }}
                        />

                        {/* Visual Waveform Peak Bars */}
                        <div className="absolute inset-0 flex items-center gap-1 pointer-events-none">
                          {(rec.peaks || []).map((heightNorm, barIdx) => {
                            const totalBars = rec.peaks?.length || 36;
                            const barPercent = (barIdx / Math.max(1, totalBars - 1)) * 100;
                            const isBarActive = isPlaying && barPercent <= progressPercent;

                            return (
                              <div
                                key={barIdx}
                                className="flex-1 flex items-center justify-center h-full"
                              >
                                <div
                                  className={`w-full rounded-full ${isPlaying ? '' : 'transition-colors duration-150'} ${
                                    isBarActive
                                      ? 'bg-indigo-600 dark:bg-indigo-400'
                                      : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-slate-400'
                                  }`}
                                  style={{
                                    height: `${Math.max(6, Math.round(heightNorm * 26))}px`,
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* Scrub Head Pin */}
                        {isPlaying && (
                          <div
                            className="absolute top-0 bottom-0 w-1.5 bg-indigo-600 dark:bg-indigo-300 rounded-full shadow-md pointer-events-none z-10 -translate-x-1/2"
                            style={{ left: `${progressPercent}%` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Progress Timestamps */}
                    <div className="flex items-center justify-between text-[10.5px] font-mono font-bold text-slate-400 mt-1 px-1">
                      <span>{isPlaying ? formatSecs(playbackTime) : '00:00'}</span>
                      <span>{formatSecs(Math.round(effectiveDuration))}</span>
                    </div>
                  </div>

                  {/* Row 4: Dedicated Footer Actions with Text Labels */}
                  <div className="pt-1 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {/* Export to Phone Public Storage */}
                      <button
                        type="button"
                        onClick={() => downloadToPhoneStorage(rec)}
                        className="px-3 py-1.5 rounded-xl liquid-glass-btn text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
                        title="Save audio file to phone storage (Documents/nTools/Recordings)"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export</span>
                      </button>

                      {/* Share Audio */}
                      <button
                        type="button"
                        onClick={() => shareRecording(rec)}
                        className="px-3 py-1.5 rounded-xl liquid-glass-btn text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
                        title="Share audio recording"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>
                    </div>

                    {/* Delete Recording */}
                    <button
                      type="button"
                      onClick={() => deleteRecording(rec.id)}
                      className="px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 active:scale-95 transition cursor-pointer flex items-center gap-1 text-xs font-bold"
                      title="Delete recording"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
