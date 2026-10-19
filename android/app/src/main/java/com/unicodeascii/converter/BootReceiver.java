package com.unicodeascii.converter;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class BootReceiver extends BroadcastReceiver {

    public static final int UPCOMING_ALARM_NOTIF_ID = 9001;
    public static final String UPCOMING_ALARM_CHANNEL_ID = "ntools_upcoming_alarms_v2";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (action == null) return;

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "android.intent.action.LOCKED_BOOT_COMPLETED".equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action) ||
            "com.htc.intent.action.QUICKBOOT_POWERON".equals(action) ||
            Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action) ||
            Intent.ACTION_DATE_CHANGED.equals(action) ||
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(action)) {
            rescheduleAllClockAlarms(context);
            rescheduleAllTaskAlarms(context);
            rescheduleAllCalendarReminders(context);
        }
    }

    public static void rescheduleAllClockAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String alarmsJsonStr = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        long now = System.currentTimeMillis();
        long earliestTriggerAt = Long.MAX_VALUE;
        String earliestTime = "";
        String earliestLabel = "";
        String earliestId = "";
        boolean hasActiveAlarm = false;

        java.util.Set<String> currentlyScheduledIds = new java.util.HashSet<>();

        try {
            JSONArray arr = new JSONArray(alarmsJsonStr);

            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject alarm = arr.getJSONObject(i);
                    String id = alarm.optString("id", "alarm_" + i);

                    if (!alarm.optBoolean("isEnabled", false)) {
                        // Cancel obsolete or disabled alarm pending intent
                        try {
                            Intent cancelIntent = new Intent(context, AlarmReceiver.class);
                            cancelIntent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                            cancelIntent.setData(Uri.parse("ntools://alarm/" + id));
                            cancelIntent.setPackage(context.getPackageName());
                            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                            PendingIntent cancelPI = PendingIntent.getBroadcast(context, id.hashCode() & 0x7FFFFFFF, cancelIntent, flags);
                            alarmManager.cancel(cancelPI);
                        } catch (Exception ignored) {}
                        continue;
                    }

                    String time = alarm.optString("time", "07:00");
                    String label = alarm.optString("label", "Alarm");
                    String soundType = alarm.optString("soundType", "twin_bell");

                    String[] timeParts = time.split(":");
                    if (timeParts.length == 2) {
                        int hour = Integer.parseInt(timeParts[0].trim());
                        int min = Integer.parseInt(timeParts[1].trim());

                        JSONArray daysArr = alarm.optJSONArray("days");
                        List<Integer> daysList = new ArrayList<>();
                        if (daysArr != null) {
                            for (int d = 0; d < daysArr.length(); d++) {
                                daysList.add(daysArr.getInt(d));
                            }
                        }

                        Calendar targetCal = Calendar.getInstance();
                        targetCal.set(Calendar.HOUR_OF_DAY, hour);
                        targetCal.set(Calendar.MINUTE, min);
                        targetCal.set(Calendar.SECOND, 0);
                        targetCal.set(Calendar.MILLISECOND, 0);

                        String skippedDate = prefs.getString(id + "_skipped_date", "");
                        SimpleDateFormat sdfDate = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault());
                        String todayDateStr = sdfDate.format(new Date(now));
                        if (!skippedDate.isEmpty() && skippedDate.compareTo(todayDateStr) < 0) {
                            // Purge expired skipped date older than today so it never lingers
                            prefs.edit().remove(id + "_skipped_date").commit();
                            skippedDate = "";
                        }

                        if (daysList.isEmpty()) {
                            // If time has passed today (<= now), schedule for tomorrow
                            if (targetCal.getTimeInMillis() <= now) {
                                targetCal.add(Calendar.DAY_OF_YEAR, 1);
                            }
                        } else {
                            boolean found = false;
                            for (int daysAhead = 0; daysAhead <= 14; daysAhead++) {
                                Calendar checkCal = Calendar.getInstance();
                                checkCal.setTimeInMillis(now);
                                checkCal.add(Calendar.DAY_OF_YEAR, daysAhead);
                                checkCal.set(Calendar.HOUR_OF_DAY, hour);
                                checkCal.set(Calendar.MINUTE, min);
                                checkCal.set(Calendar.SECOND, 0);
                                checkCal.set(Calendar.MILLISECOND, 0);

                                int jsDayOfWeek = checkCal.get(Calendar.DAY_OF_WEEK) - 1;
                                if (daysList.contains(jsDayOfWeek) && checkCal.getTimeInMillis() > now) {
                                    String targetDateStr = sdfDate.format(checkCal.getTime());
                                    if (!skippedDate.isEmpty() && skippedDate.equals(targetDateStr)) {
                                        // User dismissed upcoming occurrence for this day early -> advance to next
                                        continue;
                                    }
                                    targetCal = checkCal;
                                    found = true;
                                    break;
                                }
                            }
                            if (!found) {
                                targetCal.add(Calendar.DAY_OF_YEAR, 7);
                            }
                        }

                        long triggerAt = targetCal.getTimeInMillis();

                        // 1. Set High-Priority Exact Alarm via AlarmClockInfo
                        // Under USE_EXACT_ALARM, setAlarmClock() is directly granted and is the ONLY
                        // API that activates Android's system status bar alarm symbol next to WiFi/battery
                        // and guarantees Doze-bypassing wake-up.
                        Intent alarmIntent = new Intent(context, AlarmReceiver.class);
                        alarmIntent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                        alarmIntent.setData(Uri.parse("ntools://alarm/" + id));
                        alarmIntent.setPackage(context.getPackageName());
                        alarmIntent.putExtra("alarmId", id);
                        alarmIntent.putExtra("alarmTime", time);
                        alarmIntent.putExtra("alarmLabel", label);
                        alarmIntent.putExtra("alarmSound", soundType);

                        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

                        PendingIntent pi = PendingIntent.getBroadcast(context, id.hashCode() & 0x7FFFFFFF, alarmIntent, flags);

                        Intent showIntent = new Intent(context, MainActivity.class);
                        showIntent.putExtra("route", "clock");
                        showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                        PendingIntent showPI = PendingIntent.getActivity(context, (id + "_show").hashCode() & 0x7FFFFFFF, showIntent, flags);

                        try {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAt, showPI);
                                alarmManager.setAlarmClock(info, pi);
                            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                            } else {
                                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                            }
                        } catch (SecurityException se) {
                            // Graceful fallback if exact alarm permission was denied or restricted
                            try {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                                } else {
                                    alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                                }
                            } catch (Exception seFallback) {
                                try {
                                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                                    } else {
                                        alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                                    }
                                } catch (Exception ignored) {}
                            }
                        }

                        currentlyScheduledIds.add(id);

                        // Track earliest upcoming alarm for ongoing notification
                        if (triggerAt > now && triggerAt < earliestTriggerAt) {
                            earliestTriggerAt = triggerAt;
                            earliestTime = time;
                            earliestLabel = label;
                            earliestId = id;
                            hasActiveAlarm = true;
                        }
                    }
                } catch (Exception itemEx) {
                    itemEx.printStackTrace();
                }
            }

            // Clean up any previously scheduled alarms that were deleted from the list
            try {
                String previousScheduledIdsStr = prefs.getString("active_scheduled_alarm_ids", "");
                if (!previousScheduledIdsStr.isEmpty()) {
                    String[] prevIds = previousScheduledIdsStr.split(",");
                    for (String oldId : prevIds) {
                        if (!oldId.isEmpty() && !currentlyScheduledIds.contains(oldId)) {
                            try {
                                Intent cancelIntent = new Intent(context, AlarmReceiver.class);
                                cancelIntent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                                cancelIntent.setData(Uri.parse("ntools://alarm/" + oldId));
                                cancelIntent.setPackage(context.getPackageName());
                                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                                PendingIntent cancelPI = PendingIntent.getBroadcast(context, oldId.hashCode() & 0x7FFFFFFF, cancelIntent, flags);
                                alarmManager.cancel(cancelPI);
                            } catch (Exception ignored) {}
                        }
                    }
                }
                StringBuilder sb = new StringBuilder();
                for (String sid : currentlyScheduledIds) {
                    if (sb.length() > 0) sb.append(",");
                    sb.append(sid);
                }
                prefs.edit().putString("active_scheduled_alarm_ids", sb.toString()).commit();
            } catch (Exception ignored) {}

            // 2. Manage 15-minute Pre-Alarm notification
            if (hasActiveAlarm && earliestTriggerAt != Long.MAX_VALUE) {
                long upcomingTriggerAt = earliestTriggerAt - (15 * 60 * 1000L);
                if (now >= upcomingTriggerAt) {
                    // Within 15 minutes of earliest alarm -> show notification now
                    updateUpcomingAlarmNotification(context, earliestTriggerAt, earliestTime, earliestLabel, earliestId);
                    cancelUpcomingScheduleBroadcast(context);
                } else {
                    // More than 15 minutes away -> dismiss notification now, and schedule exact broadcast at upcomingTriggerAt
                    cancelUpcomingAlarmNotification(context);
                    scheduleUpcomingNotification(context, upcomingTriggerAt, earliestTriggerAt, earliestTime, earliestLabel, earliestId);
                }
            } else {
                cancelUpcomingAlarmNotification(context);
                cancelUpcomingScheduleBroadcast(context);
            }
        } catch (Exception ignored) {}
    }

    public static void updateUpcomingAlarmNotification(Context context, long triggerAt, String timeStr, String label, String alarmId) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try {
                    nm.deleteNotificationChannel("ntools_upcoming_alarms");
                } catch (Exception ignored) {}

                NotificationChannel channel = new NotificationChannel(
                    UPCOMING_ALARM_CHANNEL_ID,
                    "Upcoming Alarms",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                channel.setDescription("Shows 15-minute upcoming alarm alerts with dismiss action");
                channel.setShowBadge(true);
                channel.setSound(null, null);
                channel.enableVibration(false);
                nm.createNotificationChannel(channel);
            }

            Calendar targetCal = Calendar.getInstance();
            targetCal.setTimeInMillis(triggerAt);

            SimpleDateFormat format12h = new SimpleDateFormat("hh:mm a", Locale.getDefault());
            String displayTime = format12h.format(targetCal.getTime());

            long diffMs = triggerAt - System.currentTimeMillis();
            long minsLeft = Math.max(1, (diffMs + 59999L) / 60000L);
            String countdownText = minsLeft <= 1 ? "in 1 min" : "in " + minsLeft + " mins";

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.putExtra("route", "clock");
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
            int openReq = ("upcoming_open_" + alarmId).hashCode() & 0x7FFFFFFF;
            PendingIntent openPI = PendingIntent.getActivity(context, openReq, openIntent, flags);

            Intent dismissIntent = new Intent(context, AlarmReceiver.class);
            dismissIntent.setAction(AlarmReceiver.ACTION_DISMISS_UPCOMING);
            dismissIntent.setData(Uri.parse("ntools://alarm/dismiss_upcoming/" + alarmId));
            dismissIntent.setPackage(context.getPackageName());
            dismissIntent.putExtra("alarmId", alarmId);
            dismissIntent.putExtra("triggerAt", triggerAt);
            int dismissReq = ("upcoming_dismiss_" + alarmId).hashCode() & 0x7FFFFFFF;
            PendingIntent dismissPI = PendingIntent.getBroadcast(context, dismissReq, dismissIntent, flags);

            boolean hasLabel = (label != null && !label.trim().isEmpty() && !label.equalsIgnoreCase("Alarm"));
            String alarmTitle = hasLabel
                ? "⏰ Upcoming Alarm • " + displayTime + " (" + label.trim() + ")"
                : "⏰ Upcoming Alarm • " + displayTime;

            String alarmSubtext = "Rings " + countdownText + " • Tap 'Turn Off' to dismiss";

            NotificationCompat.Builder builder =
                new NotificationCompat.Builder(context, UPCOMING_ALARM_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_stat_alarm)
                    .setContentTitle(alarmTitle)
                    .setContentText(alarmSubtext)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setOngoing(false)
                    .setAutoCancel(true)
                    .setContentIntent(openPI)
                    .addAction(R.drawable.ic_stat_alarm, "Turn Off", dismissPI)
                    .addAction(R.drawable.ic_stat_alarm, "Open Clock", openPI);

            nm.notify(UPCOMING_ALARM_NOTIF_ID, builder.build());
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void scheduleUpcomingNotification(Context context, long showAt, long triggerAt, String timeStr, String label, String alarmId) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;

            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_SHOW_UPCOMING);
            intent.setData(Uri.parse("ntools://alarm_upcoming/single"));
            intent.setPackage(context.getPackageName());
            intent.putExtra("alarmId", alarmId);
            intent.putExtra("alarmTime", timeStr);
            intent.putExtra("alarmLabel", label);
            intent.putExtra("triggerAt", triggerAt);

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

            PendingIntent pi = PendingIntent.getBroadcast(context, AlarmReceiver.UPCOMING_SCHEDULE_REQUEST_CODE, intent, flags);

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, showAt, pi);
                } else {
                    alarmManager.setExact(AlarmManager.RTC_WAKEUP, showAt, pi);
                }
            } catch (SecurityException se) {
                try {
                    alarmManager.set(AlarmManager.RTC_WAKEUP, showAt, pi);
                } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void cancelUpcomingScheduleBroadcast(Context context) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;

            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_SHOW_UPCOMING);
            intent.setData(Uri.parse("ntools://alarm_upcoming/single"));
            intent.setPackage(context.getPackageName());

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

            PendingIntent pi = PendingIntent.getBroadcast(context, AlarmReceiver.UPCOMING_SCHEDULE_REQUEST_CODE, intent, flags);
            alarmManager.cancel(pi);
        } catch (Exception ignored) {}
    }

    public static void cancelUpcomingAlarmNotification(Context context) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(UPCOMING_ALARM_NOTIF_ID);
            }
        } catch (Exception ignored) {}
    }

    public static void rescheduleAllTaskAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String tasksJsonStr = prefs.getString(AppWidgetSyncPlugin.KEY_TASKS, "[]");

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault());
        long now = System.currentTimeMillis();

        try {
            JSONArray arr = new JSONArray(tasksJsonStr);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject task = arr.getJSONObject(i);
                if (task.optBoolean("isCompleted", false)) continue;

                String dueDate = task.optString("dueDate", "");
                String dueTime = task.optString("dueTime", "09:00");
                if (dueDate.isEmpty()) continue;

                String dateStr = dueDate + " " + dueTime;
                Date d = sdf.parse(dateStr);
                if (d == null) continue;

                long triggerAt = d.getTime();
                if (triggerAt <= now) continue;

                String id = task.optString("id", "task_" + i);
                String title = task.optString("title", "Task Due");
                String priority = task.optString("priority", "medium");

                Intent intent = new Intent(context, TaskReminderReceiver.class);
                intent.putExtra("taskId", id);
                intent.putExtra("taskTitle", title);
                intent.putExtra("taskPriority", priority);
                intent.putExtra("taskDueDate", dueDate);
                intent.putExtra("taskDueTime", dueTime);

                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

                PendingIntent pi = PendingIntent.getBroadcast(context, Math.abs(id.hashCode()), intent, flags);

                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }
                } catch (SecurityException se) {
                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                        } else {
                            alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                        }
                    } catch (Exception ignored) {}
                }
            }
        } catch (Exception ignored) {}
    }

    public static void rescheduleAllCalendarReminders(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String eventsJson = prefs.getString(AppWidgetSyncPlugin.KEY_CALENDAR, "[]");

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        SimpleDateFormat sdfDate = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault());
        long now = System.currentTimeMillis();

        try {
            // 1. Schedule Daily 6:00 AM Morning Schedule Briefing
            Calendar morningCal = Calendar.getInstance();
            morningCal.set(Calendar.HOUR_OF_DAY, 6);
            morningCal.set(Calendar.MINUTE, 0);
            morningCal.set(Calendar.SECOND, 0);
            morningCal.set(Calendar.MILLISECOND, 0);
            if (morningCal.getTimeInMillis() <= now) {
                morningCal.add(Calendar.DAY_OF_YEAR, 1);
            }

            Intent briefingIntent = new Intent(context, CalendarReminderReceiver.class);
            briefingIntent.setAction(CalendarReminderReceiver.ACTION_DAILY_SCHEDULE_6AM);

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

            PendingIntent briefingPI = PendingIntent.getBroadcast(context, 600600, briefingIntent, flags);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, morningCal.getTimeInMillis(), briefingPI);
                } else {
                    alarmManager.setExact(AlarmManager.RTC_WAKEUP, morningCal.getTimeInMillis(), briefingPI);
                }
            } catch (SecurityException se) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, morningCal.getTimeInMillis(), briefingPI);
                    } else {
                        alarmManager.set(AlarmManager.RTC_WAKEUP, morningCal.getTimeInMillis(), briefingPI);
                    }
                } catch (Exception ignored) {}
            }

            // 2. Schedule Event-Specific Prior-Day Reminders
            JSONArray arr = new JSONArray(eventsJson);
            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject ev = arr.getJSONObject(i);
                    if (ev.optBoolean("isCompleted", false)) continue;

                    String dateStr = ev.optString("date", "");
                    if (dateStr.isEmpty()) continue;

                    Date eventDate = sdfDate.parse(dateStr);
                    if (eventDate == null) continue;

                    String id = ev.optString("id", "cal_evt_" + i);
                    String title = ev.optString("title", "Event");
                    String cat = ev.optString("category", "personal");
                    String time = ev.optString("startTime", "");
                    boolean isWished = ev.optBoolean("isWished", false);

                    // A. Prior-Day 8:00 PM Reminder
                    Calendar calPrior = Calendar.getInstance();
                    calPrior.setTime(eventDate);
                    calPrior.add(Calendar.DAY_OF_YEAR, -1);
                    calPrior.set(Calendar.HOUR_OF_DAY, 20); // 8:00 PM prior evening
                    calPrior.set(Calendar.MINUTE, 0);
                    calPrior.set(Calendar.SECOND, 0);

                    long triggerPrior = calPrior.getTimeInMillis();
                    if (triggerPrior > now) {
                        Intent intentPrior = new Intent(context, CalendarReminderReceiver.class);
                        intentPrior.putExtra("eventId", id);
                        intentPrior.putExtra("eventTitle", title);
                        intentPrior.putExtra("eventCategory", cat);
                        intentPrior.putExtra("eventDate", dateStr);
                        intentPrior.putExtra("eventTime", time);
                        intentPrior.putExtra("isTomorrow", true);
                        intentPrior.putExtra("isWished", isWished);

                        PendingIntent piPrior = PendingIntent.getBroadcast(context, Math.abs((id + "_prior").hashCode()), intentPrior, flags);
                        try {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerPrior, piPrior);
                            } else {
                                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerPrior, piPrior);
                            }
                        } catch (SecurityException se) {
                            try {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerPrior, piPrior);
                                } else {
                                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerPrior, piPrior);
                                }
                            } catch (Exception ignored) {}
                        }
                    }

                    // B. On-the-Day Notification
                    Calendar calDay = Calendar.getInstance();
                    calDay.setTime(eventDate);
                    int eventHour = 9;
                    int eventMinute = 0;

                    if (time != null && time.contains(":")) {
                        try {
                            String[] parts = time.split(":");
                            eventHour = Integer.parseInt(parts[0].trim());
                            eventMinute = Integer.parseInt(parts[1].trim());
                        } catch (Exception ignored) {}
                    }

                    calDay.set(Calendar.HOUR_OF_DAY, eventHour);
                    calDay.set(Calendar.MINUTE, eventMinute);
                    calDay.set(Calendar.SECOND, 0);

                    long triggerDay = calDay.getTimeInMillis();
                    if (triggerDay > now) {
                        Intent intentDay = new Intent(context, CalendarReminderReceiver.class);
                        intentDay.putExtra("eventId", id);
                        intentDay.putExtra("eventTitle", title);
                        intentDay.putExtra("eventCategory", cat);
                        intentDay.putExtra("eventDate", dateStr);
                        intentDay.putExtra("eventTime", time);
                        intentDay.putExtra("isTomorrow", false);
                        intentDay.putExtra("isWished", isWished);

                        PendingIntent piDay = PendingIntent.getBroadcast(context, Math.abs((id + "_day").hashCode()), intentDay, flags);
                        try {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerDay, piDay);
                            } else {
                                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerDay, piDay);
                            }
                        } catch (SecurityException se) {
                            try {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerDay, piDay);
                                } else {
                                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerDay, piDay);
                                }
                            } catch (Exception ignored) {}
                        }
                    }
                } catch (Exception itemEx) {
                    itemEx.printStackTrace();
                }
            }
        } catch (Exception ignored) {}
    }
}
