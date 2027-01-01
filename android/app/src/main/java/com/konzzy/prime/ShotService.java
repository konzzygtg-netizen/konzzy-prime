package com.konzzy.prime;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Environment;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.ByteBuffer;

public class ShotService extends Service {
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("shot", "Tangkapan layar", NotificationManager.IMPORTANCE_LOW));
        startForeground(2, new Notification.Builder(this, "shot")
                .setContentTitle("Mengambil tangkapan layar")
                .setSmallIcon(android.R.drawable.ic_menu_camera)
                .build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        try {
            MediaProjection projection = getSystemService(MediaProjectionManager.class)
                    .getMediaProjection(intent.getIntExtra("code", 0), intent.getParcelableExtra("data"));
            projection.registerCallback(new MediaProjection.Callback() {}, handler);
            DisplayMetrics size = new DisplayMetrics();
            getSystemService(WindowManager.class).getDefaultDisplay().getRealMetrics(size);
            ImageReader reader = ImageReader.newInstance(size.widthPixels, size.heightPixels, PixelFormat.RGBA_8888, 2);
            VirtualDisplay display = projection.createVirtualDisplay("shot", size.widthPixels, size.heightPixels,
                    size.densityDpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader.getSurface(), null, handler);
            handler.postDelayed(() -> {
                try (Image image = reader.acquireLatestImage()) {
                    share(image, size.widthPixels, size.heightPixels);
                } catch (Exception e) {
                    Toast.makeText(this, "Gagal mengambil layar", Toast.LENGTH_LONG).show();
                }
                display.release();
                projection.stop();
                FloatService.restore();
                stopSelf();
            }, 1200);
        } catch (Exception e) {
            Toast.makeText(this, "Gagal mengambil layar", Toast.LENGTH_LONG).show();
            FloatService.restore();
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void share(Image image, int width, int height) throws Exception {
        Image.Plane plane = image.getPlanes()[0];
        ByteBuffer buffer = plane.getBuffer();
        Bitmap full = Bitmap.createBitmap(plane.getRowStride() / plane.getPixelStride(), height, Bitmap.Config.ARGB_8888);
        full.copyPixelsFromBuffer(buffer);
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, "konzzy-layar-" + System.currentTimeMillis() + ".png");
        values.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES);
        Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        try (OutputStream out = getContentResolver().openOutputStream(uri)) {
            Bitmap.createBitmap(full, 0, 0, width, height).compress(Bitmap.CompressFormat.PNG, 100, out);
        }
        Intent send = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(new Intent(send).setPackage("com.google.android.apps.bard"));
        } catch (Exception noGemini) {
            startActivity(Intent.createChooser(send, "Kirim ke").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
    }
}
