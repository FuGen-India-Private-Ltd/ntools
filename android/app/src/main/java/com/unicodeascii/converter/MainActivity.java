package com.unicodeascii.converter;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    public static MainActivity instance = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        instance = this;
        registerPlugin(AppWidgetSyncPlugin.class);
        super.onCreate(savedInstanceState);
        requestNeededPermissions();
        try {
            BootReceiver.rescheduleAllClockAlarms(this);
            BootReceiver.rescheduleAllTaskAlarms(this);
            BootReceiver.rescheduleAllCalendarReminders(this);
        } catch (Exception ignored) {}
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                android.webkit.WebView wv = getBridge().getWebView();
                android.webkit.WebSettings ws = wv.getSettings();
                ws.setDomStorageEnabled(true);
                ws.setDatabaseEnabled(true);
                ws.setCacheMode(android.webkit.WebSettings.LOAD_DEFAULT);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ws.setOffscreenPreRaster(true);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ws.setSafeBrowsingEnabled(true);
                }
                wv.setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null);

                wv.setWebChromeClient(new com.getcapacitor.BridgeWebChromeClient(getBridge()) {
                    @Override
                    public void onPermissionRequest(final android.webkit.PermissionRequest request) {
                        MainActivity.this.runOnUiThread(() -> {
                            // Validate origin: only honor permission requests from trusted local application origin
                            android.net.Uri origin = request.getOrigin();
                            String host = origin != null ? origin.getHost() : null;
                            boolean isLocalHost = host != null && (host.equals("localhost") || host.equals("127.0.0.1"));
                            if (!isLocalHost) {
                                request.deny();
                                return;
                            }

                            boolean hasAudio = false;
                            for (String res : request.getResources()) {
                                if (android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                                    hasAudio = true;
                                    break;
                                }
                            }
                            if (hasAudio) {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                                    if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                                        request.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                                    } else {
                                        pendingPermissionRequest = request;
                                        requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 101);
                                    }
                                } else {
                                    request.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                                }
                            } else {
                                request.deny();
                            }
                        });
                    }
                });
            }
        } catch (Exception ignored) {}
        try {
            handleIntent(getIntent());
        } catch (Exception ignored) {}

        // Global layout listener to instantly broadcast soft keyboard visibility changes to WebView
        try {
            final android.view.View decorView = getWindow().getDecorView();
            decorView.getViewTreeObserver().addOnGlobalLayoutListener(new android.view.ViewTreeObserver.OnGlobalLayoutListener() {
                private boolean wasOpen = false;
                @Override
                public void onGlobalLayout() {
                    boolean isNowOpen = false;
                    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
                        android.view.WindowInsets insets = decorView.getRootWindowInsets();
                        if (insets != null) {
                            isNowOpen = insets.isVisible(android.view.WindowInsets.Type.ime());
                        }
                    } else {
                        android.graphics.Rect r = new android.graphics.Rect();
                        decorView.getWindowVisibleDisplayFrame(r);
                        int screenHeight = decorView.getRootView().getHeight();
                        int keypadHeight = screenHeight - r.bottom;
                        isNowOpen = keypadHeight > screenHeight * 0.18;
                    }
                    if (isNowOpen != wasOpen) {
                        wasOpen = isNowOpen;
                        if (isNowOpen) {
                            dispatchJsEvent("native-keyboard-show");
                        } else {
                            dispatchJsEvent("native-keyboard-hide");
                        }
                    }
                }
            });
        } catch (Exception ignored) {}
    }

    public static android.webkit.PermissionRequest pendingPermissionRequest = null;

    @Override
    public void onPause() {
        super.onPause();
        // Pause WebView JS timers and rendering threads when minimized to eliminate phone hanging/stutter
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().onPause();
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        // Resume WebView when user returns
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().onResume();
            }
        } catch (Exception ignored) {}

        // Ensure alarms and upcoming status bar notifications are synchronized when app resumes
        try {
            BootReceiver.rescheduleAllClockAlarms(this);
        } catch (Exception ignored) {}

        // Broadcast permissions-updated so web UI permission cards/modals refresh immediately
        try {
            dispatchJsEvent("permissions-updated");
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().postDelayed(() -> dispatchJsEvent("permissions-updated"), 350);
                getBridge().getWebView().postDelayed(() -> dispatchJsEvent("permissions-updated"), 1000);
                getBridge().getWebView().postDelayed(() -> dispatchJsEvent("permissions-updated"), 2200);
            }
        } catch (Exception ignored) {}
    }

    private void requestNeededPermissions() {
        try {
            java.util.ArrayList<String> perms = new java.util.ArrayList<>();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    perms.add(android.Manifest.permission.POST_NOTIFICATIONS);
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    perms.add(android.Manifest.permission.RECORD_AUDIO);
                }
            }
            if (!perms.isEmpty()) {
                requestPermissions(perms.toArray(new String[0]), 101);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
                if (am != null && !am.canScheduleExactAlarms()) {
                    dispatchJsEvent("exact-alarm-permission-needed");
                }
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (pendingPermissionRequest != null) {
            boolean audioGranted = false;
            if (permissions != null && grantResults != null) {
                for (int i = 0; i < permissions.length; i++) {
                    if (android.Manifest.permission.RECORD_AUDIO.equals(permissions[i]) && grantResults.length > i && grantResults[i] == PackageManager.PERMISSION_GRANTED) {
                        audioGranted = true;
                    }
                }
            }
            try {
                if (audioGranted) {
                    pendingPermissionRequest.grant(pendingPermissionRequest.getResources());
                } else {
                    pendingPermissionRequest.deny();
                }
            } catch (Exception ignored) {}
            pendingPermissionRequest = null;
        }
        dispatchJsEvent("permissions-updated");
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().postDelayed(() -> dispatchJsEvent("permissions-updated"), 350);
                getBridge().getWebView().postDelayed(() -> dispatchJsEvent("permissions-updated"), 1000);
            }
        } catch (Exception ignored) {}
    }

    private boolean isExitingFromBack = false;

    @Override
    public void onBackPressed() {
        if (isExitingFromBack) {
            super.onBackPressed();
            return;
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(
                "(function() { " +
                "  if (typeof window.handleAppBackButton === 'function') { " +
                "    return window.handleAppBackButton() ? 'true' : 'false'; " +
                "  } " +
                "  return 'false'; " +
                "})()",
                value -> {
                    if (value == null || !"\"true\"".equals(value)) {
                        runOnUiThread(() -> {
                            isExitingFromBack = true;
                            MainActivity.super.onBackPressed();
                            isExitingFromBack = false;
                        });
                    }
                }
            );
        } else {
            super.onBackPressed();
        }
    }

    @Override
    public void onDestroy() {
        if (instance == this) {
            instance = null;
        }
        super.onDestroy();
    }

    public static void dispatchJsEvent(String eventName) {
        if (instance != null && instance.getBridge() != null && instance.getBridge().getWebView() != null) {
            final String quotedEvent = JSONObject.quote(eventName);
            instance.runOnUiThread(() -> {
                try {
                    instance.getBridge().getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent(" + quotedEvent + "));", null
                    );
                } catch (Exception ignored) {}
            });
        }
    }

    public static String pendingRoute = null;
    public static String pendingExternalMdName = null;
    public static String pendingExternalMdContent = null;

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        try {
            handleIntent(intent);
        } catch (Exception ignored) {}
    }

    private String resolveDisplayName(android.net.Uri uri) {
        String name = null;
        if ("content".equalsIgnoreCase(uri.getScheme())) {
            try (android.database.Cursor cursor = getContentResolver().query(
                    uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int idx = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
                    if (idx >= 0) name = cursor.getString(idx);
                }
            } catch (Exception ignored) {}
        }
        if (name == null || name.trim().isEmpty()) {
            String last = uri.getLastPathSegment();
            if (last != null) {
                int slash = last.lastIndexOf('/');
                name = slash >= 0 ? last.substring(slash + 1) : last;
            }
        }
        return (name != null && !name.trim().isEmpty()) ? name.trim() : "document.md";
    }

    private String readTextFromUri(android.net.Uri uri) {
        final int MAX_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
        try (java.io.InputStream is = getContentResolver().openInputStream(uri)) {
            if (is == null) return null;
            java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int total = 0;
            int n;
            while ((n = is.read(chunk)) != -1) {
                if (total + n > MAX_BYTES) {
                    buffer.write(chunk, 0, MAX_BYTES - total);
                    break;
                }
                buffer.write(chunk, 0, n);
                total += n;
            }
            return buffer.toString("UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        try {
            String route = null;

            // 1. Check intent URI data (content://, file://, or app://unicodeascii.converter/#...)
            android.net.Uri data = intent.getData();
            if (data != null) {
                String scheme = data.getScheme();
                if ("content".equalsIgnoreCase(scheme) || "file".equalsIgnoreCase(scheme)) {
                    String mime = intent.getType();
                    if (mime == null) {
                        try { mime = getContentResolver().getType(data); } catch (Exception ignored) {}
                    }
                    String fileName = resolveDisplayName(data);
                    String lowerName = fileName.toLowerCase(java.util.Locale.ROOT);
                    boolean isMarkdown = lowerName.endsWith(".md") || lowerName.endsWith(".markdown")
                        || lowerName.endsWith(".txt")
                        || (mime != null && (mime.contains("markdown") || mime.equals("text/plain")));

                    if (isMarkdown) {
                        String text = readTextFromUri(data);
                        if (text != null) {
                            pendingExternalMdName = fileName;
                            pendingExternalMdContent = text;
                            pendingRoute = "files?tab=md-viewer";
                            deliverRouteToWebView("files?tab=md-viewer");
                            dispatchJsEvent("app-open-markdown");
                            return;
                        }
                    }
                }

                String fragment = data.getFragment();
                if (fragment != null && !fragment.trim().isEmpty()) {
                    route = fragment.trim();
                } else {
                    String path = data.getPath();
                    if (path != null && path.length() > 1) {
                        route = path.substring(1).trim();
                    }
                }
            }

            // 2. Fallback to extra string "route"
            if (route == null || route.isEmpty()) {
                route = intent.getStringExtra("route");
            }

            if (route != null && !route.trim().isEmpty()) {
                route = route.trim();
                if (route.startsWith("#")) {
                    route = route.substring(1);
                }
                if (route.startsWith("/")) {
                    route = route.substring(1);
                }
                String baseRoute = route.split("\\?")[0].toLowerCase(java.util.Locale.ROOT);
                java.util.Set<String> allowedRoutes = new java.util.HashSet<>(java.util.Arrays.asList(
                    "home", "ascii", "calc", "clock", "calendar", "tasks",
                    "notes", "files", "voice", "settings", "encoders", "fancy", "widgets"
                ));
                if (!allowedRoutes.contains(baseRoute)) {
                    return;
                }
                pendingRoute = route;
                final String finalRoute = route;

                // Dispatch to WebView via hash and CustomEvent
                deliverRouteToWebView(finalRoute);
            }
        } catch (Exception ignored) {}
    }

    private void deliverRouteToWebView(String route) {
        if (route == null || route.isEmpty()) return;
        final String quotedRoute = JSONObject.quote(route);

        Runnable dispatchNav = () -> {
            try {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function() { " +
                        "  try { " +
                        "    var r = " + quotedRoute + "; " +
                        "    window.location.hash = r; " +
                        "    window.dispatchEvent(new CustomEvent('app-route-navigate', { detail: { route: r } })); " +
                        "  } catch(e) {} " +
                        "})()", null
                    );
                }
            } catch (Exception ignored) {}
        };

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(dispatchNav);
            // Re-dispatch after short delay to ensure React components mounted during cold boot
            getBridge().getWebView().postDelayed(dispatchNav, 350);
            getBridge().getWebView().postDelayed(dispatchNav, 900);
        }
    }
}
