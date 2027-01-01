package com.yushichivnllc.tanime;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UnsupportedEncodingException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Minimal HTTPS JSON client; no Next.js, Capacitor, or third-party HTTP library. */
public final class ApiClient {
    public static final String API_BASE = "https://phim.nguonc.com/api";

    public interface Callback {
        void onSuccess(JSONObject payload);
        void onError(String message);
    }

    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    private ApiClient() {
    }

    public static void getAsync(String path, Callback callback) {
        EXECUTOR.execute(() -> {
            try {
                JSONObject payload = get(path);
                MAIN.post(() -> callback.onSuccess(payload));
            } catch (Exception error) {
                String message = error.getMessage();
                if (message == null || message.trim().isEmpty()) {
                    message = "Không thể kết nối máy chủ.";
                }
                String finalMessage = message;
                MAIN.post(() -> callback.onError(finalMessage));
            }
        });
    }

    public static JSONObject get(String path) throws IOException, JSONException {
        HttpURLConnection connection = (HttpURLConnection) new URL(API_BASE + path).openConnection();
        try {
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(20000);
            connection.setRequestMethod("GET");
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("User-Agent", "T-ANIME-Native/1.0");
            int status = connection.getResponseCode();
            InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            String body = stream == null ? "" : read(stream);
            if (status < 200 || status >= 300) {
                throw new IOException("Máy chủ trả về HTTP " + status);
            }
            return new JSONObject(body);
        } finally {
            connection.disconnect();
        }
    }

    public static JSONArray items(JSONObject payload) {
        if (payload == null) return new JSONArray();
        JSONObject data = payload.optJSONObject("data");
        if (data != null) {
            JSONArray items = data.optJSONArray("items");
            if (items != null) return items;
        }
        JSONArray items = payload.optJSONArray("items");
        return items == null ? new JSONArray() : items;
    }

    public static String encode(String value) {
        try {
            return URLEncoder.encode(value == null ? "" : value, "UTF-8");
        } catch (UnsupportedEncodingException impossible) {
            return value == null ? "" : value;
        }
    }

    private static String read(InputStream stream) throws IOException {
        try (InputStreamReader reader = new InputStreamReader(stream, StandardCharsets.UTF_8)) {
            StringBuilder result = new StringBuilder();
            char[] buffer = new char[4096];
            int count;
            while ((count = reader.read(buffer)) != -1) {
                result.append(buffer, 0, count);
            }
            return result.toString();
        }
    }
}
