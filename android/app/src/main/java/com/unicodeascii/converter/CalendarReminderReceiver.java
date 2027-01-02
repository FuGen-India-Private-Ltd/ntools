package com.unicodeascii.converter;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class CalendarReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL_ID = "ntools_calendar_reminders";
    public static final String ACTION_DAILY_SCHEDULE_6AM = "com.unicodeascii.converter.ACTION_DAILY_SCHEDULE_6AM";
    public static final String ACTION_MARK_WISHED = "com.unicodeascii.converter.ACTION_MARK_WISHED";
    public static final String ACTION_COMPLETE_EVENT = "com.unicodeascii.converter.ACTION_COMPLETE_EVENT";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        android.os.PowerManager pm = (android.os.PowerManager) context.getSystemService(Context.POWER_SERVICE);
        android.os.PowerManager.WakeLock wl = null;
        if (pm != null) {
            try {
                wl = pm.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "ntools:cal_reminder_wake");
                wl.acquire(10000L); // 10s maximum to guarantee notification posting
            } catch (Exception ignored) {}
        }

        try {
            String action = intent.getAction();

            // 1. Morning 6:00 AM Daily Briefing
            if (ACTION_DAILY_SCHEDULE_6AM.equals(action)) {
                handleDailySchedule6AM(context);
                // Re-schedule for next morning
                BootReceiver.rescheduleAllCalendarReminders(context);
                return;
            }

            // 2. Mark Event / Birthday as Complete or Wished
            if (ACTION_COMPLETE_EVENT.equals(action) || ACTION_MARK_WISHED.equals(action)) {
                String eventId = intent.getStringExtra("eventId");
                handleCompleteEvent(context, eventId);
                return;
            }

            // 3. Regular Event / Birthday / Prior-Day Notification
            handleEventReminder(context, intent);
        } finally {
            if (wl != null && wl.isHeld()) {
                try {
                    wl.release();
                } catch (Exception ignored) {}
            }
        }
    }

    private void handleDailySchedule6AM(Context context) {
        try {
            createNotificationChannel(context);

            SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String eventsJson = prefs.getString(AppWidgetSyncPlugin.KEY_CALENDAR, "[]");
            String tasksJson = prefs.getString(AppWidgetSyncPlugin.KEY_TASKS, "[]");

            Calendar cal = Calendar.getInstance();
            SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            SimpleDateFormat displayFormat = new SimpleDateFormat("EEEE, MMM d", Locale.getDefault());
            String todayIso = sdf.format(cal.getTime());
            String todayFormatted = displayFormat.format(cal.getTime());

            StringBuilder summary = new StringBuilder();
            int itemCount = 0;

            // Check events
            try {
                JSONArray eventsArr = new JSONArray(eventsJson);
                for (int i = 0; i < eventsArr.length(); i++) {
                    JSONObject ev = eventsArr.getJSONObject(i);
                    if (ev.optBoolean("isCompleted", false)) continue;
                    if (todayIso.equals(ev.optString("date", ""))) {
                        String title = ev.optString("title", "Event");
                        String cat = ev.optString("category", "");
                        if ("birthday".equalsIgnoreCase(cat)) {
                            summary.append("🎂 Birthday: ").append(title).append("\n");
                        } else if ("holiday".equalsIgnoreCase(cat) || title.contains("Festival")) {
                            summary.append("🌟 ").append(title).append("\n");
                        } else {
                            summary.append("📌 ").append(title).append("\n");
                        }
                        itemCount++;
                    }
                }
            } catch (Exception ignored) {}

            // Check fixed solar festival if none found
            int m = cal.get(Calendar.MONTH) + 1;
            int day = cal.get(Calendar.DAY_OF_MONTH);
            if (itemCount == 0) {
                if (m == 11 && day == 1) {
                    summary.append("🌟 Kannada Rajyotsava (ಕರ್ನಾಟಕ ರಾಜ್ಯೋತ್ಸವ)\n");
                    itemCount++;
                } else if (m == 1 && day == 14) {
                    summary.append("🌾 Makara Sankranti (ಎಳ್ಳು-ಬೆಲ್ಲ)\n");
                    itemCount++;
                } else if (m == 1 && day == 26) {
                    summary.append("🇮🇳 Republic Day (ಗಣರಾಜ್ಯೋತ್ಸವ)\n");
                    itemCount++;
                } else if (m == 8 && day == 15) {
                    summary.append("🇮🇳 Independence Day (ಸ್ವಾತಂತ್ರ್ಯ ದಿನ)\n");
                    itemCount++;
                } else if (m == 10 && day == 2) {
                    summary.append("🕊️ Gandhi Jayanti (ಗಾಂಧಿ ಜಯಂತಿ)\n");
                    itemCount++;
                }
            }

            // Check tasks due today
            try {
                JSONArray tasksArr = new JSONArray(tasksJson);
                int tasksDue = 0;
                for (int i = 0; i < tasksArr.length(); i++) {
                    JSONObject t = tasksArr.getJSONObject(i);
                    if (!t.optBoolean("isCompleted", false) && todayIso.equals(t.optString("dueDate", ""))) {
                        tasksDue++;
                    }
                }
                if (tasksDue > 0) {
                    summary.append("☑ ").append(tasksDue).append(" task").append(tasksDue > 1 ? "s" : "").append(" due today\n");
                    itemCount += tasksDue;
                }
            } catch (Exception ignored) {}

            String notifText = summary.toString().trim();
            if (notifText.isEmpty()) {
                notifText = "No events or deadlines scheduled for today. Have a productive day!";
            }

            Intent appIntent = new Intent(context, MainActivity.class);
            appIntent.setAction(Intent.ACTION_VIEW);
            appIntent.setData(Uri.parse("app://unicodeascii.converter/#calendar"));
            appIntent.putExtra("route", "calendar");
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

            PendingIntent appPendingIntent = PendingIntent.getActivity(context, 60001, appIntent, flags);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_alarm)
                .setContentTitle("☀️ Today's Schedule • " + todayFormatted)
                .setContentText(itemCount > 0 ? itemCount + " items today: " + notifText.replace("\n", " • ") : notifText)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(notifText))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_EVENT)
                .setAutoCancel(true)
                .setContentIntent(appPendingIntent);

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(60000, builder.build());
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void handleCompleteEvent(Context context, String eventId) {
        try {
            if (eventId != null) {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(eventId.hashCode() & 0x7FFFFFFF);
                }

                SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
                String eventsJson = prefs.getString(AppWidgetSyncPlugin.KEY_CALENDAR, "[]");
                JSONArray arr = new JSONArray(eventsJson);
                JSONArray updated = new JSONArray();
                String todayIso = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date());

                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    if (eventId.equals(obj.optString("id"))) {
                        String cat = obj.optString("category", "");
                        if ("birthday".equalsIgnoreCase(cat)) {
                            obj.put("isWished", true);
                            obj.put("wishedDate", todayIso);
                        } else {
                            obj.put("isCompleted", true);
                        }
                    }
                    updated.put(obj);
                }

                prefs.edit().putString(AppWidgetSyncPlugin.KEY_CALENDAR, updated.toString()).apply();
                MainActivity.dispatchJsEvent("calendar-event-completed");
                MainActivity.dispatchJsEvent("birthday-wished-updated");
                try {
                    CalendarWidget.updateAllWidgets(context);
                } catch (Exception ignored) {}
            }
            Toast.makeText(context, "Completed ✓", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void handleEventReminder(Context context, Intent intent) {
        String eventId = intent.getStringExtra("eventId");
        String eventTitle = intent.getStringExtra("eventTitle");
        String eventCategory = intent.getStringExtra("eventCategory");
        String eventDate = intent.getStringExtra("eventDate");
        String eventTime = intent.getStringExtra("eventTime");
        boolean isTomorrow = intent.getBooleanExtra("isTomorrow", true);
        boolean isWished = intent.getBooleanExtra("isWished", false);

        if (eventTitle == null || eventTitle.isEmpty()) {
            eventTitle = "Upcoming Calendar Event";
        }

        createNotificationChannel(context);

        Intent appIntent = new Intent(context, MainActivity.class);
        appIntent.setAction(Intent.ACTION_VIEW);
        appIntent.setData(Uri.parse("app://unicodeascii.converter/#calendar"));
        appIntent.putExtra("route", "calendar");
        appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

        PendingIntent appPendingIntent = PendingIntent.getActivity(
            context,
            (eventId != null ? eventId : "cal").hashCode() & 0x7FFFFFFF,
            appIntent,
            flags
        );

        String notifTitle;
        String notifText;

        boolean isBirthday = "birthday".equalsIgnoreCase(eventCategory);

        if (isBirthday) {
            if (isTomorrow) {
                notifTitle = "🎂 Tomorrow: " + eventTitle + "'s Birthday!";
                notifText = "Don't forget to wish them tomorrow! 🎂";
            } else {
                notifTitle = "🎂 Today: " + eventTitle + "'s Birthday!";
                notifText = isWished ? "Marked as wished 🎉" : "Birthday celebration today! Don't forget to wish them 🎂";
            }
        } else if ("anniversary".equalsIgnoreCase(eventCategory)) {
            notifTitle = (isTomorrow ? "💍 Tomorrow: " : "💍 Today: ") + eventTitle;
            notifText = isTomorrow ? "Anniversary celebration tomorrow!" : "Happy Anniversary celebration today!";
        } else if ("holiday".equalsIgnoreCase(eventCategory)) {
            notifTitle = (isTomorrow ? "🌟 Tomorrow: " : "🌟 Today: ") + eventTitle;
            notifText = "Regional Festival & Holiday Reminder";
        } else {
            notifTitle = (isTomorrow ? "📅 Tomorrow: " : "📅 Today: ") + eventTitle;
            notifText = (eventTime != null && !eventTime.isEmpty()) ? "Scheduled at " + eventTime : "Upcoming scheduled event reminder";
        }

        Uri soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_alarm)
            .setContentTitle(notifTitle)
            .setContentText(notifText)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(notifText))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_EVENT)
            .setSound(soundUri)
            .setVibrate(new long[]{0, 300, 200, 300})
            .setContentIntent(appPendingIntent);

        // On-the-day notifications: sticky from 12 'o clock with complete OK action button
        if (!isTomorrow && !isWished) {
            builder.setOngoing(true);
            builder.setAutoCancel(false);

            // Action to Complete / OK directly from notification
            Intent completeIntent = new Intent(context, CalendarReminderReceiver.class);
            completeIntent.setAction(ACTION_COMPLETE_EVENT);
            completeIntent.setPackage(context.getPackageName());
            completeIntent.putExtra("eventId", eventId);
            PendingIntent completePI = PendingIntent.getBroadcast(
                context,
                (eventId != null ? eventId + "_ok" : "ok").hashCode() & 0x7FFFFFFF,
                completeIntent,
                flags
            );

            builder.addAction(R.drawable.ic_stat_alarm, "OK ✓", completePI);
        } else {
            builder.setAutoCancel(true);
        }

        NotificationManager notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notificationManager != null) {
            notificationManager.notify(eventId != null ? (eventId.hashCode() & 0x7FFFFFFF) : 8881, builder.build());
        }
    }

    private void createNotificationChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            CharSequence name = "Calendar & Birthday Reminders";
            String description = "Daily 6:00 AM schedule briefings, event notices, and sticky birthday reminders";
            int importance = NotificationManager.IMPORTANCE_HIGH;
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, name, importance);
            channel.setDescription(description);
            channel.enableVibration(true);
            channel.enableLights(true);

            NotificationManager notificationManager = context.getSystemService(NotificationManager.class);
            if (notificationManager != null) {
                notificationManager.createNotificationChannel(channel);
            }
        }
    }
}
