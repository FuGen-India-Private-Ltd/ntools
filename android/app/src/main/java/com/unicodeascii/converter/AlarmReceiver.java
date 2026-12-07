package com.unicodeascii.converter;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;

import android.net.Uri;
import androidx.core.app.NotificationCompat;

public class AlarmReceiver extends BroadcastReceiver {

    public static final String ACTION_ALARM_TRIGGER = "com.unicodeascii.converter.ACTION_ALARM_TRIGGER";
    public static final String ACTION_DISMISS_ALARM = "com.unicodeascii.converter.ACTION_DISMISS_ALARM";
    public static final String ACTION_SNOOZE_ALARM = "com.unicodeascii.converter.ACTION_SNOOZE_ALARM";
    public static final String ACTION_DISMISS_UPCOMING = "com.unicodeascii.converter.ACTION_DISMISS_UPCOMING";
    public static final String ACTION_SHOW_UPCOMING = "com.unicodeascii.converter.ACTION_SHOW_UPCOMING";
    public static final int UPCOMING_SCHEDULE_REQUEST_CODE = 90020;

    public static PowerManager.WakeLock sCpuWakeLock = null;
    public static PowerManager.WakeLock sScreenWakeLock = null;

    public static android.media.MediaPlayer sReceiverMediaPlayer = null;
    public static android.media.Ringtone sReceiverRingtone = null;
    public static android.os.Vibrator sReceiverVibrator = null;

    public static synchronized void acquireWakeLock(Context context) {
        if (context == null) return;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                // 1. CPU Wakelock to keep processor active (strictly PARTIAL_WAKE_LOCK)
                if (sCpuWakeLock == null || !sCpuWakeLock.isHeld()) {
                    sCpuWakeLock = pm.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK,
                        "ntools:alarm_receiver_cpu_wake"
                    );
                    sCpuWakeLock.setReferenceCounted(false);
                    sCpuWakeLock.acquire(10 * 60 * 1000L); // 10 minutes maximum duration
                }

                // 2. Screen Wakelock to immediately illuminate the display
                try {
                    if (sScreenWakeLock == null || !sScreenWakeLock.isHeld()) {
                        sScreenWakeLock = pm.newWakeLock(
                            PowerManager.SCREEN_BRIGHT_WAKE_LOCK |
                            PowerManager.ACQUIRE_CAUSES_WAKEUP |
                            PowerManager.ON_AFTER_RELEASE,
                            "ntools:alarm_receiver_screen_wake"
                        );
                        sScreenWakeLock.setReferenceCounted(false);
                        sScreenWakeLock.acquire(15 * 1000L); // 15s display illumination
                    }
                } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static synchronized void releaseWakeLock() {
        try {
            if (sCpuWakeLock != null && sCpuWakeLock.isHeld()) {
                sCpuWakeLock.release();
                sCpuWakeLock = null;
            }
        } catch (Exception ignored) {}
        try {
            if (sScreenWakeLock != null && sScreenWakeLock.isHeld()) {
                sScreenWakeLock.release();
                sScreenWakeLock = null;
            }
        } catch (Exception ignored) {}
    }

    public static void ensureMaxAlarmVolume(Context context) {
        if (context == null) return;
        try {
            android.media.AudioManager am = (android.media.AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                int maxVol = am.getStreamMaxVolume(android.media.AudioManager.STREAM_ALARM);
                int curVol = am.getStreamVolume(android.media.AudioManager.STREAM_ALARM);
                if (curVol < (int)(maxVol * 0.75f)) {
                    am.setStreamVolume(android.media.AudioManager.STREAM_ALARM, Math.max(1, (int)(maxVol * 0.85f)), 0);
                }
            }
        } catch (Exception ignored) {}
    }

    public static synchronized void startReceiverPlayback(Context context) {
        startReceiverPlayback(context, null);
    }

    public static synchronized void startReceiverPlayback(Context context, String customSound) {
        if (context == null) return;
        if (AlarmService.isRinging()) return;

        try {
            ensureMaxAlarmVolume(context);
            if (sReceiverMediaPlayer == null && sReceiverRingtone == null) {
                sReceiverMediaPlayer = new android.media.MediaPlayer();
                android.media.AudioAttributes audioAttributes = new android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_ALARM)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                sReceiverMediaPlayer.setAudioAttributes(audioAttributes);
                sReceiverMediaPlayer.setAudioStreamType(android.media.AudioManager.STREAM_ALARM);

                boolean prepared = false;
                if (customSound != null && (customSound.startsWith("content://") || customSound.startsWith("file://") || customSound.startsWith("/"))) {
                    try {
                        sReceiverMediaPlayer.setDataSource(context, Uri.parse(customSound));
                        sReceiverMediaPlayer.prepare();
                        prepared = true;
                    } catch (Exception ignored) {}
                }

                if (!prepared) {
                    try {
                        android.content.res.AssetFileDescriptor afd = context.getResources().openRawResourceFd(R.raw.alarm_twin_bell);
                        if (afd != null) {
                            sReceiverMediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                            sReceiverMediaPlayer.prepare();
                            afd.close();
                            prepared = true;
                        }
                    } catch (Exception ignored) {}
                }

                if (!prepared) {
                    try {
                        Uri alertUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM);
                        if (alertUri == null) {
                            alertUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE);
                        }
                        if (alertUri != null) {
                            sReceiverMediaPlayer.reset();
                            sReceiverMediaPlayer.setAudioAttributes(audioAttributes);
                            sReceiverMediaPlayer.setAudioStreamType(android.media.AudioManager.STREAM_ALARM);
                            sReceiverMediaPlayer.setDataSource(context, alertUri);
                            sReceiverMediaPlayer.prepare();
                            prepared = true;
                        }
                    } catch (Exception ignored) {}
                }

                if (prepared) {
                    sReceiverMediaPlayer.setLooping(true);
                    sReceiverMediaPlayer.setVolume(1.0f, 1.0f);
                    sReceiverMediaPlayer.start();
                } else {
                    Uri alertUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM);
                    if (alertUri == null) {
                        alertUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE);
                    }
                    if (alertUri != null) {
                        sReceiverRingtone = android.media.RingtoneManager.getRingtone(context, alertUri);
                        if (sReceiverRingtone != null) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                                sReceiverRingtone.setAudioAttributes(audioAttributes);
                            } else {
                                sReceiverRingtone.setStreamType(android.media.AudioManager.STREAM_ALARM);
                            }
                            sReceiverRingtone.play();
                        }
                    }
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        try {
            if (sReceiverVibrator == null) {
                sReceiverVibrator = (android.os.Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
                if (sReceiverVibrator != null && sReceiverVibrator.hasVibrator()) {
                    long[] pattern = {0, 800, 400, 800, 400, 800};
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        sReceiverVibrator.vibrate(android.os.VibrationEffect.createWaveform(pattern, 0));
                    } else {
                        sReceiverVibrator.vibrate(pattern, 0);
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    public static synchronized void stopReceiverPlayback() {
        try {
            if (sReceiverMediaPlayer != null) {
                if (sReceiverMediaPlayer.isPlaying()) {
                    sReceiverMediaPlayer.stop();
                }
                sReceiverMediaPlayer.reset();
                sReceiverMediaPlayer.release();
                sReceiverMediaPlayer = null;
            }
        } catch (Exception ignored) {}
        try {
            if (sReceiverRingtone != null) {
                sReceiverRingtone.stop();
                sReceiverRingtone = null;
            }
        } catch (Exception ignored) {}
        try {
            if (sReceiverVibrator != null) {
                sReceiverVibrator.cancel();
                sReceiverVibrator = null;
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (action == null) {
            action = ACTION_ALARM_TRIGGER; // Defensive fallback
        }

        String alarmId = intent.getStringExtra("alarmId");
        String alarmLabel = intent.getStringExtra("alarmLabel");
        String alarmTime = intent.getStringExtra("alarmTime");
        String alarmSound = intent.getStringExtra("alarmSound");

        if (alarmLabel == null || alarmLabel.isEmpty()) {
            alarmLabel = "Alarm";
        }

        // Case 1: Trigger 15-minute Pre-Alarm Warning Notification
        if (ACTION_SHOW_UPCOMING.equals(action)) {
            long triggerAt = intent.getLongExtra("triggerAt", 0L);
            if (triggerAt > System.currentTimeMillis()) {
                BootReceiver.updateUpcomingAlarmNotification(context, triggerAt, alarmTime, alarmLabel, alarmId);
            }
            return;
        }

        // Case 2: User Tapped "Turn Off" / "Dismiss Now" on 15-minute Upcoming Alarm Notification
        if (ACTION_DISMISS_UPCOMING.equals(action)) {
            long triggerAt = intent.getLongExtra("triggerAt", 0L);
            handleDismissUpcomingAlarm(context, alarmId, triggerAt);
            return;
        }

        // Case 3: User Tapped "Turn Off / Dismiss" on Ringing Notification or Overlay
        if (ACTION_DISMISS_ALARM.equals(action)) {
            handleDismissRingingAlarm(context, alarmId);
            return;
        }

        // Case 4: User Tapped "Snooze" (10m) on Notification or Overlay
        if (ACTION_SNOOZE_ALARM.equals(action)) {
            handleSnoozeRingingAlarm(context, alarmId, alarmLabel, alarmTime, alarmSound);
            return;
        }

        // Case 5: Actual Alarm Rings -> Start Multi-layer Alarm Wakeup and Foreground AlarmService
        handleActualAlarmTrigger(context, alarmId, alarmLabel, alarmTime, alarmSound);
    }

    private void handleActualAlarmTrigger(Context context, String alarmId, String alarmLabel, String alarmTime, String alarmSound) {
        final PendingResult pendingResult = goAsync();

        // 1. Acquire static WakeLock FIRST so CPU & screen wake immediately on cold start
        acquireWakeLock(context);

        // 2. Ensure Alarm Notification Channel is created immediately with USAGE_ALARM
        AlarmService.createAlarmChannel(context);

        // 3. Prepare intent for AlarmAlertOverlayActivity (full-screen lockscreen overlay)
        Intent overlayIntent = new Intent(context, AlarmAlertOverlayActivity.class);
        overlayIntent.setAction("com.unicodeascii.converter.ACTION_SHOW_ALARM_OVERLAY");
        overlayIntent.setData(Uri.parse("ntools://alarm/overlay/" + alarmId));
        overlayIntent.putExtra("alarmId", alarmId);
        overlayIntent.putExtra("alarmLabel", alarmLabel);
        overlayIntent.putExtra("alarmTime", alarmTime);
        overlayIntent.putExtra("alarmSound", alarmSound);
        overlayIntent.setFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_REORDER_TO_FRONT |
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        );

        // 4. UNCONDITIONALLY build and post the FLAG_INSISTENT Full-Screen Alarm Notification!
        // Android SystemUI uses fullScreenPI to launch the Activity over the lockscreen
        // and plays the notification channel sound & vibration directly from system_server,
        // guaranteeing the user wakes up even if background services or activities are restricted!
        try {
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) piFlags |= PendingIntent.FLAG_IMMUTABLE;

            PendingIntent fullScreenPI = PendingIntent.getActivity(
                context,
                AlarmService.NOTIFICATION_ID,
                overlayIntent,
                piFlags
            );

            int dismissReqCode = ("ring_dismiss_" + alarmId).hashCode() & 0x7FFFFFFF;
            int snoozeReqCode = ("ring_snooze_" + alarmId).hashCode() & 0x7FFFFFFF;

            Intent dismissIntent = new Intent(context, AlarmReceiver.class);
            dismissIntent.setAction(AlarmReceiver.ACTION_DISMISS_ALARM);
            dismissIntent.setData(Uri.parse("ntools://alarm/dismiss/" + alarmId));
            dismissIntent.setPackage(context.getPackageName());
            dismissIntent.putExtra("alarmId", alarmId);
            PendingIntent dismissPI = PendingIntent.getBroadcast(context, dismissReqCode, dismissIntent, piFlags);

            Intent snoozeIntent = new Intent(context, AlarmReceiver.class);
            snoozeIntent.setAction(AlarmReceiver.ACTION_SNOOZE_ALARM);
            snoozeIntent.setData(Uri.parse("ntools://alarm/snooze/" + alarmId));
            snoozeIntent.setPackage(context.getPackageName());
            snoozeIntent.putExtra("alarmId", alarmId);
            snoozeIntent.putExtra("alarmLabel", alarmLabel);
            snoozeIntent.putExtra("alarmTime", alarmTime);
            snoozeIntent.putExtra("alarmSound", alarmSound);
            PendingIntent snoozePI = PendingIntent.getBroadcast(context, snoozeReqCode, snoozeIntent, piFlags);

            String title = (alarmLabel != null && !alarmLabel.isEmpty()) ? "⏰ " + alarmLabel : "⏰ Alarm Ringing";
            String subtitle = "Scheduled for " + (alarmTime != null ? alarmTime : "now");

            Uri alertSoundUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM);
            if (alertSoundUri == null) {
                alertSoundUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE);
            }

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, AlarmService.ALARM_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_alarm)
                .setContentTitle(title)
                .setContentText(subtitle)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(false)
                .setSound(alertSoundUri, android.media.AudioManager.STREAM_ALARM)
                .setVibrate(new long[]{0, 800, 400, 800, 400, 800})
                .setContentIntent(fullScreenPI)
                .setFullScreenIntent(fullScreenPI, true)
                .addAction(R.drawable.ic_stat_alarm, "Turn Off", dismissPI)
                .addAction(R.drawable.ic_stat_alarm, "Snooze (10m)", snoozePI);

            android.app.Notification notif = builder.build();
            notif.flags |= android.app.Notification.FLAG_INSISTENT;

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(AlarmService.NOTIFICATION_ID, notif);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        // 5. Start failover audio playback & vibration right in receiver process
        startReceiverPlayback(context, alarmSound);

        // 6. Start robust Foreground Service for continuous audio playback & MediaSession
        try {
            AlarmService.startAlarm(context, alarmId, alarmLabel, alarmTime, alarmSound);
        } catch (Exception e) {
            e.printStackTrace();
        }

        // 7. Also attempt direct overlay launch (succeeds when overlay permission granted or warm process)
        try {
            context.startActivity(overlayIntent);
        } catch (Exception ignored) {}

        // 8. Cancel the upcoming notification
        BootReceiver.cancelUpcomingAlarmNotification(context);

        // 9. If one-time alarm (no repeating days), disable it right now so it never re-schedules for tomorrow!
        try {
            SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsJsonStr = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");
            JSONArray arr = new JSONArray(alarmsJsonStr);
            boolean isOneTime = false;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                if (alarmId != null && alarmId.equals(obj.optString("id"))) {
                    JSONArray daysArr = obj.optJSONArray("days");
                    if (daysArr == null || daysArr.length() == 0) {
                        isOneTime = true;
                        obj.put("isEnabled", false);
                    }
                    break;
                }
            }
            if (isOneTime) {
                prefs.edit().putString(AppWidgetSyncPlugin.KEY_ALARMS, arr.toString()).commit();
                MainActivity.dispatchJsEvent("alarms-updated");
            }
        } catch (Exception ignored) {}

        // 10. Reschedule remaining recurring alarms (+5s cutoff prevents double-fire)
        BootReceiver.rescheduleAllClockAlarms(context, true);

        // 11. Finish goAsync cleanly after 6 seconds (well below Android's 10s BroadcastReceiver ANR limit)
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
            try {
                pendingResult.finish();
            } catch (Exception ignored) {}
        }, 6000L);
    }

    private void handleDismissUpcomingAlarm(Context context, String alarmId, long triggerAt) {
        try {
            // 1. Immediately cancel the upcoming notification
            BootReceiver.cancelUpcomingAlarmNotification(context);

            // 2. Cancel today's exact AlarmManager trigger so the alarm DOES NOT sound at target time
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am != null && alarmId != null) {
                Intent cancelIntent = new Intent(context, AlarmReceiver.class);
                cancelIntent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                cancelIntent.setData(android.net.Uri.parse("ntools://alarm/" + alarmId));
                cancelIntent.setPackage(context.getPackageName());
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                PendingIntent cancelPI = PendingIntent.getBroadcast(context, alarmId.hashCode() & 0x7FFFFFFF, cancelIntent, flags);
                am.cancel(cancelPI);
            }

            // 3. Mark today skipped for recurring alarms, or disable one-time alarms
            if (alarmId != null && !alarmId.isEmpty()) {
                SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
                String alarmsJsonStr = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");
                JSONArray arr = new JSONArray(alarmsJsonStr);
                boolean isOneTime = true;
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    if (alarmId.equals(obj.optString("id"))) {
                        JSONArray daysArr = obj.optJSONArray("days");
                        if (daysArr != null && daysArr.length() > 0) {
                            isOneTime = false;
                        }
                        break;
                    }
                }

                if (isOneTime) {
                    disableOneTimeAlarm(context, alarmId);
                } else {
                    java.text.SimpleDateFormat sdf = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.getDefault());
                    String targetDateStr = (triggerAt > 0) ? sdf.format(new java.util.Date(triggerAt)) : sdf.format(new java.util.Date());
                    prefs.edit().putString(alarmId + "_skipped_date", targetDateStr).commit();
                }
            }

            // 4. Auto-reschedule so future occurrences are scheduled
            BootReceiver.rescheduleAllClockAlarms(context);

            MainActivity.dispatchJsEvent("alarms-updated");
            Toast.makeText(context, "Upcoming alarm dismissed", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void handleDismissRingingAlarm(Context context, String alarmId) {
        try {
            // 1. Stop receiver-level audio/vibration and release wake locks
            stopReceiverPlayback();
            releaseWakeLock();

            // 2. Stop foreground service audio and vibration
            AlarmService.stopAlarm(context);
            AlarmAlertOverlayActivity.dismissActiveOverlay();

            // 3. Cancel ringing notification (1001) and any fallback IDs
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(AlarmService.NOTIFICATION_ID);
                if (alarmId != null) {
                    nm.cancel(alarmId.hashCode() & 0x7FFFFFFF);
                }
            }

            // 4. If one-time alarm (no repeating days), disable it in saved preferences
            disableOneTimeAlarm(context, alarmId);

            // 5. Auto-reschedule recurring alarms for next cycle
            BootReceiver.rescheduleAllClockAlarms(context);

            MainActivity.dispatchJsEvent("alarms-updated");
            Toast.makeText(context, "Alarm turned off", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void handleSnoozeRingingAlarm(Context context, String alarmId, String alarmLabel, String alarmTime, String alarmSound) {
        try {
            // 1. Stop receiver-level audio/vibration and release wake locks
            stopReceiverPlayback();
            releaseWakeLock();

            // 2. Stop current ringing
            AlarmService.stopAlarm(context);
            AlarmAlertOverlayActivity.dismissActiveOverlay();

            // 3. Cancel ringing notification (1001)
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(AlarmService.NOTIFICATION_ID);
                if (alarmId != null) {
                    nm.cancel(alarmId.hashCode() & 0x7FFFFFFF);
                }
            }

            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am != null) {
                Intent snoozeIntent = new Intent(context, AlarmReceiver.class);
                snoozeIntent.setAction(ACTION_ALARM_TRIGGER);
                snoozeIntent.setData(android.net.Uri.parse("ntools://alarm/snooze/" + alarmId));
                snoozeIntent.putExtra("alarmId", alarmId);
                snoozeIntent.putExtra("alarmLabel", alarmLabel + " (Snoozed)");
                snoozeIntent.putExtra("alarmTime", alarmTime);
                snoozeIntent.putExtra("alarmSound", alarmSound);

                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                PendingIntent pi = PendingIntent.getBroadcast(context, (alarmId + "_snooze").hashCode() & 0x7FFFFFFF, snoozeIntent, flags);

                long triggerAt = System.currentTimeMillis() + (10 * 60 * 1000); // 10 minutes

                Intent showIntent = new Intent(context, MainActivity.class);
                showIntent.putExtra("route", "clock");
                PendingIntent showPI = PendingIntent.getActivity(context, (alarmId + "_snooze_show").hashCode() & 0x7FFFFFFF, showIntent, flags);

                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, showPI), pi);
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }
                } catch (SecurityException se) {
                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                        } else {
                            am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                        }
                    } catch (Exception fallback) {
                        try {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                            } else {
                                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                            }
                        } catch (Exception ignored) {}
                    }
                }

                BootReceiver.updateUpcomingAlarmNotification(
                    context,
                    triggerAt,
                    new java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(new java.util.Date(triggerAt)),
                    alarmLabel + " (Snoozed)",
                    alarmId
                );
            }

            Toast.makeText(context, "Alarm snoozed for 10 minutes", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void disableOneTimeAlarm(Context context, String alarmId) {
        if (alarmId == null) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsJsonStr = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");
            JSONArray arr = new JSONArray(alarmsJsonStr);
            boolean modified = false;

            for (int i = 0; i < arr.length(); i++) {
                JSONObject alarm = arr.getJSONObject(i);
                String id = alarm.optString("id", "");
                if (id.equals(alarmId)) {
                    JSONArray daysArr = alarm.optJSONArray("days");
                    if (daysArr == null || daysArr.length() == 0) {
                        // One-time alarm has completed -> turn off toggle
                        alarm.put("isEnabled", false);
                        modified = true;
                    }
                    break;
                }
            }

            if (modified) {
                prefs.edit().putString(AppWidgetSyncPlugin.KEY_ALARMS, arr.toString()).commit();
                MainActivity.dispatchJsEvent("alarms-updated");
            }
        } catch (Exception ignored) {}
    }
}
