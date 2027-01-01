package com.konzzy.prime;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int PICK_FILE = 1;
    private static final String HOST = "konzzygtg-netizen.github.io";
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest cameraRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        int dark = Color.rgb(8, 13, 27);
        getWindow().setStatusBarColor(dark);
        getWindow().setNavigationBarColor(dark);
        webView = new WebView(this);
        webView.setBackgroundColor(dark);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (!HOST.equals(request.getOrigin().getHost())) {
                    request.deny();
                    return;
                }
                cameraRequest = request;
                requestPermissions(new String[]{android.Manifest.permission.CAMERA,
                        android.Manifest.permission.RECORD_AUDIO}, 2);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("konzzy".equals(uri.getScheme())) {
                    startFloating();
                    return true;
                }
                if (HOST.equals(uri.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }
        });
        webView.setDownloadListener((url, agent, disposition, mime, length) -> saveDataUrl(url));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(dark);
        root.setFitsSystemWindows(true);
        root.addView(webView);
        setContentView(root);
        if (savedInstanceState == null) webView.loadUrl("https://" + HOST + "/konzzy-prime/");
        else webView.restoreState(savedInstanceState);
    }

    private void startFloating() {
        if (Build.VERSION.SDK_INT < 26) {
            Toast.makeText(this, "Perlu Android 8 ke atas", Toast.LENGTH_LONG).show();
        } else if (!android.provider.Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Izinkan tampil di atas aplikasi lain, lalu coba lagi", Toast.LENGTH_LONG).show();
            startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName())));
        } else {
            startForegroundService(new Intent(this, FloatService.class));
            moveTaskToBack(true);
        }
    }

    private void saveDataUrl(String url) {
        if (!url.startsWith("data:image/")) return;
        try {
            String type = url.substring(5, url.indexOf(';'));
            byte[] bytes = Base64.decode(url.substring(url.indexOf(',') + 1), Base64.DEFAULT);
            String name = "konzzy-" + System.currentTimeMillis() + (type.endsWith("png") ? ".png" : ".jpg");
            OutputStream out;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, type);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                out = getContentResolver().openOutputStream(
                        getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values));
            } else {
                out = new FileOutputStream(new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name));
            }
            try (OutputStream o = out) {
                o.write(bytes);
            }
            Toast.makeText(this, "Tersimpan: " + name, Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "Gagal menyimpan", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code != 2 || cameraRequest == null) return;
        java.util.ArrayList<String> allowed = new java.util.ArrayList<>();
        for (String resource : cameraRequest.getResources()) {
            String needed = PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource) ? android.Manifest.permission.CAMERA
                    : PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource) ? android.Manifest.permission.RECORD_AUDIO : null;
            if (needed != null && checkSelfPermission(needed) == PackageManager.PERMISSION_GRANTED) allowed.add(resource);
        }
        if (allowed.isEmpty()) cameraRequest.deny();
        else cameraRequest.grant(allowed.toArray(new String[0]));
        cameraRequest = null;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }
}
