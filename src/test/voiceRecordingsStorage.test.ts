import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadAllVoiceRecordings,
  persistVoiceRecording,
  removeVoiceRecording,
  SavedRecording,
} from '../lib/voiceRecordingsStorage';

// In-memory mock for Node test environment
const mockStorage: Record<string, string> = {};
globalThis.localStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, val: string) => { mockStorage[key] = val; },
  removeItem: (key: string) => { delete mockStorage[key]; },
  clear: () => { Object.keys(mockStorage).forEach((k) => delete mockStorage[k]); },
  key: (i: number) => Object.keys(mockStorage)[i] || null,
  length: 0,
};

describe('Voice Recordings Persistent Storage & Migration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates legacy recordings stored in localStorage into storage seamlessly', async () => {
    const legacyRec: SavedRecording = {
      id: 'rec_1700000000000',
      name: 'Old Meeting Note',
      timestamp: 'Oct 25, 08:30 PM',
      durationSec: 45,
      dataUrl: 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////FUmpZpkq17GDD0JAWJlhZ1YmQIO2B9q7l72+k2026',
      mimeType: 'audio/webm',
      sizeBytes: 1024,
      category: 'meeting',
      isFavorite: true,
      peaks: [0.2, 0.4, 0.6],
    };

    localStorage.setItem('ntools_saved_voice_recordings', JSON.stringify([legacyRec]));

    const loaded = await loadAllVoiceRecordings();
    expect(loaded.length).toBeGreaterThanOrEqual(1);
    const found = loaded.find((r) => r.id === legacyRec.id);
    expect(found).toBeDefined();
    expect(found?.name).toBe('Old Meeting Note');
    expect(found?.isFavorite).toBe(true);
  });

  it('persists and removes recordings reliably', async () => {
    const newRec: SavedRecording = {
      id: 'rec_9999999999999',
      name: 'Quick Audio Memo',
      timestamp: 'Oct 25, 09:00 PM',
      durationSec: 15,
      dataUrl: 'data:audio/mp4;base64,AAAAHGZ0eXBtcDQyAAAAAG1wNDJpc29tYXZjMQAA',
      mimeType: 'audio/mp4',
      sizeBytes: 512,
      category: 'idea',
      isFavorite: false,
      peaks: [0.5, 0.8],
    };

    await persistVoiceRecording(newRec);
    let all = await loadAllVoiceRecordings();
    expect(all.some((r) => r.id === newRec.id)).toBe(true);

    await removeVoiceRecording(newRec.id);
    all = await loadAllVoiceRecordings();
    expect(all.some((r) => r.id === newRec.id)).toBe(false);
  });
});
