package com.shadowrun.game;

import android.app.Activity;
import android.app.Presentation;
import android.content.Context;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Optional read-only second display; the existing Activity retains the sole engine and save store. */
public final class DualScreenCompanion implements DisplayManager.DisplayListener {
    private static final String HOST = "appassets.androidplatform.net";
    private final Activity activity;
    private final WebView game;
    private final DisplayManager displays;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final android.content.SharedPreferences prefs;
    private volatile Panel panel;
    private boolean started;
    private volatile boolean ready;
    private volatile boolean enabled;
    private final boolean supported;

    DualScreenCompanion(Activity activity, WebView game) {
        this.activity = activity;
        this.game = game;
        displays = (DisplayManager) activity.getSystemService(Context.DISPLAY_SERVICE);
        prefs = activity.getSharedPreferences("dual-screen-companion", Context.MODE_PRIVATE);
        supported = android.os.Build.MODEL.toLowerCase(Locale.ROOT).contains("thor");
        enabled = supported && prefs.getBoolean("enabled", false);
        if (supported) game.addJavascriptInterface(new GameBridge(), "RogueDualNative");
    }

    void start() {
        if (!supported || started || displays == null) return;
        started = true;
        displays.registerDisplayListener(this, ui);
        refresh();
    }
    void stop() {
        if (started) displays.unregisterDisplayListener(this);
        started = false;
        closePanel();
    }
    void destroy() {
        stop();
        if (supported) game.removeJavascriptInterface("RogueDualNative");
    }

    @Override public void onDisplayAdded(int id) { refresh(); }
    @Override public void onDisplayRemoved(int id) { refresh(); }
    @Override public void onDisplayChanged(int id) { refresh(); }

    private Display findBottom() {
        if (!enabled || !started || displays == null) return null;
        Display primary = android.os.Build.VERSION.SDK_INT >= 30
            ? activity.getDisplay() : activity.getWindowManager().getDefaultDisplay();
        if (primary == null || primary.getDisplayId() != Display.DEFAULT_DISPLAY) return null;
        for (Display d : displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            if (d.getDisplayId() == primary.getDisplayId() || !d.isValid() ||
                d.getState() == Display.STATE_OFF) continue;
            // Do not pick an arbitrary HDMI monitor. The Thor identifies its built-in panel as Screen-2.
            if ("Screen-2".equalsIgnoreCase(d.getName())) return d;
        }
        return null;
    }

    private void refresh() {
        Display d = findBottom();
        if (panel != null && d != null && panel.isShowing() &&
            panel.getDisplay().getDisplayId() == d.getDisplayId()) return;
        closePanel();
        if (d == null) return;
        try {
            Panel p = new Panel(activity, d);
            panel = p;
            p.setOnDismissListener(dialog -> {
                if (panel == p) { panel = null; ready = false; notifyActive(false); }
                p.release();
            });
            p.show();
        } catch (RuntimeException e) {
            android.util.Log.w("RogueDualScreen", "Second display unavailable; using normal layout", e);
            closePanel();
        }
    }
    private void notifyActive(boolean active) {
        game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.setActive("+active+")", null);
    }
    private void closePanel() {
        ready = false;
        Panel old = panel;
        panel = null;
        if (old != null) {
            old.dismiss(); old.release();
            notifyActive(false);
        }
    }
    private void push(String json) {
        if (ready && panel != null && panel.browser != null)
            panel.browser.evaluateJavascript("window.RogueDualPanel&&window.RogueDualPanel.render("+
                JSONObject.quote(json)+")", null);
    }

    public final class GameBridge {
        @JavascriptInterface public boolean supported() { return supported; }
        @JavascriptInterface public boolean enabled() { return enabled; }
        @JavascriptInterface public boolean available() { return ready; }
        @JavascriptInterface public void setEnabled(boolean value) {
            ui.post(() -> {
                enabled = supported && value;
                prefs.edit().putBoolean("enabled", enabled).apply();
                refresh();
            });
        }
        @JavascriptInterface public void publish(String json) {
            if (json == null || json.length() > 350000) return;
            final Panel current = panel;
            ui.post(() -> { if (ready && current == panel) push(json); });
        }
    }

    private final class Panel extends Presentation {
        private WebView browser;
        Panel(Context context, Display display) { super(context, display, android.R.style.Theme_Material_NoActionBar); }
        @Override protected void onCreate(Bundle state) {
            super.onCreate(state);
            if (getWindow() != null) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
            browser = new WebView(getContext());
            setContentView(browser);
            browser.setDefaultFocusHighlightEnabled(false);
            WebSettings s = browser.getSettings();
            s.setJavaScriptEnabled(true); s.setDomStorageEnabled(false);
            s.setAllowFileAccess(false); s.setAllowContentAccess(false);
            s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
            s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            s.setGeolocationEnabled(false);
            browser.addJavascriptInterface(new PanelBridge(), "RogueDualPanelNative");
            browser.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) { return true; }
                @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    String path = uri.getPath();
                    if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                        uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443) ||
                        path == null || path.contains("..") || path.contains("\\")) return missing();
                    String f = path.substring(1);
                    boolean uiFile = f.equals("dual-screen-panel.html") || f.equals("dual-screen-panel.js") ||
                        f.equals("dual-screen-panel.css");
                    boolean art = (f.startsWith("assets/") || f.startsWith("textures/")) &&
                        f.toLowerCase(Locale.ROOT).matches(".*\\.(png|jpe?g|webp|gif)$");
                    if (!uiFile && !art) return missing();
                    String ext = f.substring(f.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                    String mime = ext.equals("js") ? "text/javascript" : ext.equals("css") ? "text/css" :
                        ext.equals("html") ? "text/html" : MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    Map<String,String> headers = new HashMap<>();
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Referrer-Policy", "no-referrer");
                    headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
                    try {
                        return new WebResourceResponse(mime == null ? "application/octet-stream" : mime,
                            uiFile ? "UTF-8" : null, 200, "OK", headers, activity.getAssets().open("web/"+f));
                    } catch (IOException e) { return missing(); }
                }
            });
            browser.loadUrl("https://"+HOST+"/dual-screen-panel.html");
        }
        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        void release() {
            WebView w = browser;
            browser = null;
            if (w != null) { w.removeJavascriptInterface("RogueDualPanelNative"); w.stopLoading(); w.destroy(); }
        }
        public final class PanelBridge {
            @JavascriptInterface public void loaded() {
                ui.post(() -> { if (panel == Panel.this && browser != null) { ready = true; notifyActive(true); } });
            }
            @JavascriptInterface public void setMode(String mode) {
                if (!"card".equals(mode) && !"other".equals(mode)) return;
                ui.post(() -> { if (ready && panel == Panel.this)
                    game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.setMode("+JSONObject.quote(mode)+")", null); });
            }
            @JavascriptInterface public void exportSnapshot() {
                ui.post(() -> { if (ready && panel == Panel.this)
                    game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.openExport()", null); });
            }
        }
    }
}
