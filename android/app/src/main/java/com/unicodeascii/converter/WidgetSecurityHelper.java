package com.unicodeascii.converter;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.util.UUID;

/**
 * Cryptographic token verification helper for internal AppWidget broadcasts.
 * Defends against cross-application intent spoofing and unauthorized widget manipulation.
 */
public final class WidgetSecurityHelper {

    public static final String EXTRA_SECURITY_TOKEN = "com.unicodeascii.converter.EXTRA_WIDGET_SECURITY_TOKEN";
    private static final String PREF_SECURITY_TOKEN = "app_internal_widget_security_token";
    private static volatile String sCachedToken = null;

    private WidgetSecurityHelper() {}

    /**
     * Retrieves or generates a cryptographically random token unique to this installation,
     * stored securely in the app's private SharedPreferences.
     */
    public static synchronized String getSecurityToken(Context context) {
        if (sCachedToken != null) {
            return sCachedToken;
        }
        try {
            SharedPreferences sp = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            sCachedToken = sp.getString(PREF_SECURITY_TOKEN, null);
            if (sCachedToken == null) {
                sCachedToken = UUID.randomUUID().toString();
                sp.edit().putString(PREF_SECURITY_TOKEN, sCachedToken).apply();
            }
        } catch (Exception e) {
            sCachedToken = UUID.randomUUID().toString();
        }
        return sCachedToken;
    }

    /**
     * Attaches the explicit application package and authentication token to an outgoing AppWidget Intent.
     */
    public static void secureIntent(Context context, Intent intent) {
        if (context != null && intent != null) {
            intent.setPackage(context.getPackageName());
            intent.putExtra(EXTRA_SECURITY_TOKEN, getSecurityToken(context));
        }
    }

    /**
     * Verifies that the incoming broadcast Intent carries the matching internal security token.
     * Rejects unauthenticated cross-app broadcast spoofing.
     */
    public static boolean isIntentAuthorized(Context context, Intent intent) {
        if (context == null || intent == null) {
            return false;
        }
        String receivedToken = intent.getStringExtra(EXTRA_SECURITY_TOKEN);
        if (receivedToken == null || receivedToken.isEmpty()) {
            return false;
        }
        String expectedToken = getSecurityToken(context);
        return expectedToken != null && expectedToken.equals(receivedToken);
    }
}
