package com.yushichivnllc.tanime;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.widget.ImageView;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Loads posters without adding an image-library dependency to the APK. */
final class ImageLoader {
    private static final ExecutorService EXECUTOR = Executors.newFixedThreadPool(2);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    private ImageLoader() {
    }

    static void load(ImageView view, String url) {
        view.setTag(url);
        if (url == null || url.isEmpty()) return;
        EXECUTOR.execute(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                try (InputStream stream = connection.getInputStream()) {
                    Bitmap bitmap = BitmapFactory.decodeStream(stream);
                    if (bitmap != null) {
                        MAIN.post(() -> {
                            if (url.equals(view.getTag())) view.setImageBitmap(bitmap);
                        });
                    }
                }
            } catch (Exception ignored) {
                // Keep the native placeholder when a CDN image is unavailable.
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }
}
