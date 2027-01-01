package com.konzzy.prime;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.GridLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public class FloatService extends Service {
    private static final String SITE = "https://konzzygtg-netizen.github.io/konzzy-prime/";
    private static FloatService running;
    private WindowManager manager;
    private TextView handle;
    private GridLayout side;
    private LinearLayout window;
    private WebView web;
    private TextView title;
    private WindowManager.LayoutParams handleParams, sideParams, windowParams;
    private boolean windowOpen, big;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        running = this;
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("float", "Mode melayang", NotificationManager.IMPORTANCE_LOW));
        Notification note = new Notification.Builder(this, "float")
                .setContentTitle("KONZZY PRIME melayang")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, note);
        manager = getSystemService(WindowManager.class);

        handle = label("›", 22);
        handleParams = params(dp(26), dp(70), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        drag(handle, handle, handleParams, () -> {
            sideParams.y = handleParams.y;
            handle.setVisibility(View.GONE);
            side.setVisibility(View.VISIBLE);
        });

        side = new GridLayout(this);
        side.setColumnCount(2);
        side.setPadding(dp(6), dp(6), dp(6), dp(6));
        side.setBackground(round());
        item("‹\nTutup", this::collapse);
        item("✨\nGemini", () -> {
            collapse();
            startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://gemini.google.com/app"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        });
        item("✦\nKONZZY", () -> open("KONZZY AI", SITE));
        item("📸\nPotret", this::shot);
        item("🔎\nBrowser", () -> open("Browser", SITE + "tools.html#web"));
        item("🧮\nHitung", () -> open("Kalkulator", SITE + "tools.html#calc"));
        item("📝\nCatat", () -> open("Catatan", SITE + "tools.html#note"));
        item("🌐\nTerjemah", () -> open("Terjemah", SITE + "tools.html#tran"));
        item("⏻\nKeluar", this::stopSelf);
        side.setVisibility(View.GONE);
        sideParams = params(-2, -2, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);

        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        window = new LinearLayout(this);
        window.setOrientation(LinearLayout.VERTICAL);
        window.setBackground(round());
        window.setPadding(dp(4), dp(4), dp(4), dp(4));
        LinearLayout bar = new LinearLayout(this);
        title = label("", 15);
        TextView resize = label("⤢", 18);
        TextView close = label("✕", 18);
        bar.addView(title, new LinearLayout.LayoutParams(0, dp(40), 1));
        bar.addView(resize, new LinearLayout.LayoutParams(dp(44), dp(40)));
        bar.addView(close, new LinearLayout.LayoutParams(dp(44), dp(40)));
        window.addView(bar);
        window.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        window.setVisibility(View.GONE);
        windowParams = params(0, 0, WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL);
        windowParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        windowParams.x = dp(40);
        windowParams.y = dp(80);
        size();
        drag(title, window, windowParams, null);
        resize.setOnClickListener(v -> {
            big = !big;
            size();
            manager.updateViewLayout(window, windowParams);
        });
        close.setOnClickListener(v -> {
            windowOpen = false;
            window.setVisibility(View.GONE);
        });

        manager.addView(window, windowParams);
        manager.addView(side, sideParams);
        manager.addView(handle, handleParams);
        handleParams.y = dp(200);
        manager.updateViewLayout(handle, handleParams);
    }

    private void size() {
        android.util.DisplayMetrics screen = getResources().getDisplayMetrics();
        windowParams.width = (int) (screen.widthPixels * (big ? 0.96 : 0.76));
        windowParams.height = (int) (screen.heightPixels * (big ? 0.75 : 0.48));
        if (big) windowParams.x = 0;
    }

    private void open(String name, String url) {
        collapse();
        title.setText("  " + name);
        if (!url.equals(web.getUrl())) web.loadUrl(url);
        windowOpen = true;
        window.setVisibility(View.VISIBLE);
    }

    private void collapse() {
        side.setVisibility(View.GONE);
        handle.setVisibility(View.VISIBLE);
    }

    private void shot() {
        if (Build.VERSION.SDK_INT < 29) {
            Toast.makeText(this, "Perlu Android 10 ke atas", Toast.LENGTH_LONG).show();
            return;
        }
        side.setVisibility(View.GONE);
        window.setVisibility(View.GONE);
        startActivity(new Intent(this, ShotActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    static void restore() {
        if (running == null) return;
        running.handle.setVisibility(View.VISIBLE);
        if (running.windowOpen) running.window.setVisibility(View.VISIBLE);
    }

    private void item(String text, Runnable action) {
        String[] parts = text.split("\n");
        LinearLayout tile = new LinearLayout(this);
        tile.setOrientation(LinearLayout.VERTICAL);
        tile.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView icon = label(parts[0], 20);
        GradientDrawable square = round();
        square.setColor(Color.rgb(68, 66, 76));
        icon.setBackground(square);
        tile.addView(icon, new LinearLayout.LayoutParams(dp(46), dp(46)));
        tile.addView(label(parts[1], 10));
        tile.setOnClickListener(v -> action.run());
        GridLayout.LayoutParams cell = new GridLayout.LayoutParams();
        cell.width = dp(60);
        cell.height = dp(68);
        side.addView(tile, cell);
    }

    private TextView label(String text, int sp) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(sp);
        view.setTextColor(Color.WHITE);
        view.setGravity(Gravity.CENTER);
        if (text.length() == 1 && text.equals("›")) view.setBackground(round());
        return view;
    }

    private GradientDrawable round() {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(Color.argb(238, 32, 30, 40));
        shape.setCornerRadius(dp(16));
        return shape;
    }

    private void drag(View grip, View target, WindowManager.LayoutParams p, Runnable tap) {
        grip.setOnTouchListener(new View.OnTouchListener() {
            float downX, downY;
            int startX, startY;

            @Override
            public boolean onTouch(View view, MotionEvent event) {
                float dx = event.getRawX() - downX, dy = event.getRawY() - downY;
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    downX = event.getRawX();
                    downY = event.getRawY();
                    startX = p.x;
                    startY = p.y;
                } else if (event.getAction() == MotionEvent.ACTION_MOVE) {
                    if (target != handle) p.x = startX + (int) dx;
                    p.y = startY + (int) dy;
                    manager.updateViewLayout(target, p);
                } else if (event.getAction() == MotionEvent.ACTION_UP && tap != null
                        && Math.abs(dx) < dp(10) && Math.abs(dy) < dp(10)) {
                    tap.run();
                }
                return true;
            }
        });
    }

    private WindowManager.LayoutParams params(int width, int height, int flags) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(width, height,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.START;
        return p;
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onDestroy() {
        running = null;
        if (handle != null) {
            manager.removeView(handle);
            manager.removeView(side);
            manager.removeView(window);
        }
        super.onDestroy();
    }
}
