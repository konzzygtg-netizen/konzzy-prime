package com.konzzy.prime;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;

public class FloatService extends Service {
    private static FloatService running;
    private WindowManager manager;
    private ImageView bubble;
    private LinearLayout panel;
    private WindowManager.LayoutParams bubbleParams;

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
        int size = dp(60);
        bubble = new ImageView(this);
        int icon = getApplicationInfo().icon;
        bubble.setImageResource(icon != 0 ? icon : android.R.drawable.sym_def_app_icon);
        bubbleParams = params(size, size, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        bubbleParams.y = dp(160);
        bubble.setOnTouchListener(new View.OnTouchListener() {
            float downX, downY;
            int startX, startY;

            @Override
            public boolean onTouch(View view, MotionEvent event) {
                float dx = event.getRawX() - downX, dy = event.getRawY() - downY;
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    downX = event.getRawX();
                    downY = event.getRawY();
                    startX = bubbleParams.x;
                    startY = bubbleParams.y;
                } else if (event.getAction() == MotionEvent.ACTION_MOVE) {
                    bubbleParams.x = startX + (int) dx;
                    bubbleParams.y = startY + (int) dy;
                    manager.updateViewLayout(bubble, bubbleParams);
                } else if (event.getAction() == MotionEvent.ACTION_UP && Math.abs(dx) < dp(8) && Math.abs(dy) < dp(8)) {
                    show(true);
                }
                return true;
            }
        });

        WebView web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.loadUrl("https://konzzygtg-netizen.github.io/konzzy-prime/");

        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackgroundColor(Color.rgb(33, 33, 33));
        LinearLayout bar = new LinearLayout(this);
        Button hide = new Button(this);
        hide.setText("—");
        hide.setOnClickListener(v -> show(false));
        Button close = new Button(this);
        close.setText("✕");
        close.setOnClickListener(v -> stopSelf());
        Button shot = new Button(this);
        shot.setText("📸 Gemini");
        shot.setOnClickListener(v -> {
            if (Build.VERSION.SDK_INT < 29) {
                android.widget.Toast.makeText(this, "Perlu Android 10 ke atas", android.widget.Toast.LENGTH_LONG).show();
                return;
            }
            panel.setVisibility(View.GONE);
            bubble.setVisibility(View.GONE);
            startActivity(new Intent(this, ShotActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        });
        bar.addView(shot, new LinearLayout.LayoutParams(0, -2, 1));
        Button tools = new Button(this);
        tools.setText("🧰 Alat");
        tools.setOnClickListener(v -> {
            boolean onTools = web.getUrl() != null && web.getUrl().endsWith("tools.html");
            web.loadUrl("https://konzzygtg-netizen.github.io/konzzy-prime/" + (onTools ? "" : "tools.html"));
        });
        bar.addView(tools, new LinearLayout.LayoutParams(0, -2, 1));
        bar.addView(hide, new LinearLayout.LayoutParams(0, -2, 1));
        bar.addView(close, new LinearLayout.LayoutParams(0, -2, 1));
        panel.addView(bar);
        panel.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        panel.setVisibility(View.GONE);

        WindowManager.LayoutParams panelParams = params(
                (int) (getResources().getDisplayMetrics().widthPixels * 0.94),
                (int) (getResources().getDisplayMetrics().heightPixels * 0.72),
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL);
        panelParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        manager.addView(panel, panelParams);
        manager.addView(bubble, bubbleParams);
    }

    static void restore() {
        if (running != null) running.show(false);
    }

    private void show(boolean open) {
        panel.setVisibility(open ? View.VISIBLE : View.GONE);
        bubble.setVisibility(open ? View.GONE : View.VISIBLE);
    }

    private WindowManager.LayoutParams params(int width, int height, int flags) {
        return new WindowManager.LayoutParams(width, height,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags, PixelFormat.TRANSLUCENT);
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onDestroy() {
        running = null;
        if (bubble != null) manager.removeView(bubble);
        if (panel != null) manager.removeView(panel);
        super.onDestroy();
    }
}
