package com.yushichivnllc.tanime;

import org.json.JSONObject;

/** Small native model for the movie fields used by the Android screens. */
public final class Movie {
    public String slug = "";
    public String name = "Không rõ";
    public String originName = "";
    public String content = "";
    public String thumbUrl = "";
    public String posterUrl = "";
    public String year = "";
    public String episodeCurrent = "";
    public String quality = "";
    public String language = "";

    public static Movie fromJson(JSONObject raw) {
        Movie movie = new Movie();
        if (raw == null) return movie;

        movie.slug = string(raw, "slug", "");
        movie.name = firstString(raw, "Không rõ", "name", "original_name");
        movie.originName = firstString(raw, "", "original_name", "origin_name");
        movie.content = firstString(raw, "", "description", "content");
        movie.thumbUrl = resolveImage(firstString(raw, "", "thumb_url", "thumb_url_webp", "poster_url"));
        movie.posterUrl = resolveImage(firstString(raw, "", "poster_url", "poster_url_webp", "thumb_url"));
        movie.year = firstString(raw, "", "year", "release_year");
        movie.episodeCurrent = firstString(raw, "", "current_episode", "episode_current");
        movie.quality = string(raw, "quality", "");
        movie.language = firstString(raw, "", "language", "lang");
        return movie;
    }

    public static String resolveImage(String value) {
        if (value == null) return "";
        String trimmed = value.trim();
        if (trimmed.isEmpty()) return "";
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
        if (trimmed.startsWith("//")) return "https:" + trimmed;
        return "https://img.nguonc.com/" + trimmed.replaceFirst("^/+", "");
    }

    public static String firstString(JSONObject object, String fallback, String... keys) {
        if (object == null) return fallback;
        for (String key : keys) {
            String value = string(object, key, "");
            if (!value.isEmpty()) return value;
        }
        return fallback;
    }

    public static String string(JSONObject object, String key, String fallback) {
        if (object == null || !object.has(key) || object.isNull(key)) return fallback;
        String value = object.optString(key, fallback);
        return value == null || "null".equals(value) ? fallback : value;
    }
}
