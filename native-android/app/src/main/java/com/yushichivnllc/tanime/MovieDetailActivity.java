package com.yushichivnllc.tanime;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.text.Html;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Native movie details and episode picker. */
public class MovieDetailActivity extends Activity {
    public static final String EXTRA_SLUG = "movie_slug";
    public static final String EXTRA_TITLE = "movie_title";

    private ImageView poster;
    private TextView title;
    private TextView meta;
    private TextView content;
    private ProgressBar loading;
    private TextView status;
    private LinearLayout episodeList;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_movie_detail);

        poster = findViewById(R.id.detail_poster);
        title = findViewById(R.id.detail_title);
        meta = findViewById(R.id.detail_meta);
        content = findViewById(R.id.detail_content);
        loading = findViewById(R.id.detail_loading);
        status = findViewById(R.id.detail_status);
        episodeList = findViewById(R.id.episode_list);

        findViewById(R.id.back_button).setOnClickListener(view -> finish());
        String slug = getIntent().getStringExtra(EXTRA_SLUG);
        String initialTitle = getIntent().getStringExtra(EXTRA_TITLE);
        title.setText(initialTitle == null || initialTitle.isEmpty() ? "Chi tiết phim" : initialTitle);

        if (slug == null || slug.trim().isEmpty()) {
            status.setText("Không có mã phim.");
            loading.setVisibility(View.GONE);
            return;
        }

        loading.setVisibility(View.VISIBLE);
        status.setText("Đang tải chi tiết…");
        ApiClient.getAsync("/film/" + ApiClient.encode(slug), new ApiClient.Callback() {
            @Override
            public void onSuccess(JSONObject payload) {
                if (isDestroyed()) return;
                loading.setVisibility(View.GONE);
                showDetails(payload);
            }

            @Override
            public void onError(String message) {
                if (isDestroyed()) return;
                loading.setVisibility(View.GONE);
                status.setText(message);
            }
        });
    }

    private void showDetails(JSONObject payload) {
        JSONObject movieJson = payload.optJSONObject("movie");
        if (movieJson == null) {
            JSONObject data = payload.optJSONObject("data");
            if (data != null) movieJson = data.optJSONObject("movie");
        }
        if (movieJson == null) {
            status.setText("Không tìm thấy thông tin phim.");
            return;
        }

        Movie movie = Movie.fromJson(movieJson);
        title.setText(movie.name);
        meta.setText(metaFor(movie));
        if (movie.content.isEmpty()) {
            content.setText("Chưa có mô tả.");
        } else {
            content.setText(Html.fromHtml(movie.content, Html.FROM_HTML_MODE_LEGACY));
        }
        ImageLoader.load(poster, movie.posterUrl.isEmpty() ? movie.thumbUrl : movie.posterUrl);
        showEpisodes(movieJson.optJSONArray("episodes"));
    }

    private String metaFor(Movie movie) {
        List<String> parts = new ArrayList<>();
        if (!movie.originName.isEmpty()) parts.add(movie.originName);
        if (!movie.year.isEmpty()) parts.add(movie.year);
        if (!movie.quality.isEmpty()) parts.add(movie.quality);
        if (!movie.language.isEmpty()) parts.add(movie.language);
        return parts.isEmpty() ? "Nguồn C" : TextUtils.join(" · ", parts);
    }

    private void showEpisodes(JSONArray servers) {
        episodeList.removeAllViews();
        int count = 0;
        if (servers != null) {
            for (int serverIndex = 0; serverIndex < servers.length(); serverIndex++) {
                JSONObject server = servers.optJSONObject(serverIndex);
                if (server == null) continue;
                String serverName = Movie.string(server, "server_name", "Server");
                JSONArray episodes = server.optJSONArray("items");
                if (episodes == null) episodes = server.optJSONArray("server_data");
                if (episodes == null) continue;

                for (int episodeIndex = 0; episodeIndex < episodes.length(); episodeIndex++) {
                    JSONObject episode = episodes.optJSONObject(episodeIndex);
                    if (episode == null) continue;
                    String url = episodeUrl(episode);
                    if (url.isEmpty()) continue;
                    String episodeName = Movie.firstString(episode, "1", "name", "slug");
                    addEpisodeButton(serverName + " · Tập " + episodeName, url);
                    count++;
                }
            }
        }
        status.setText(count == 0 ? "Chưa có tập phát được. " : count + " tập khả dụng.");
    }

    private String episodeUrl(JSONObject episode) {
        String[] keys = {"m3u8", "link_m3u8", "file", "url", "embed", "link_embed"};
        for (String key : keys) {
            String value = Movie.string(episode, key, "").trim();
            if (value.startsWith("https://") || value.startsWith("http://")) return value;
        }
        return "";
    }

    private void addEpisodeButton(String label, String url) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextColor(0xFF171716);
        button.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        button.setBackgroundResource(R.drawable.movie_row_background);
        button.setOnClickListener(view -> openEpisode(url, label));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        params.setMargins(0, 0, 0, dp(8));
        episodeList.addView(button, params);
    }

    private void openEpisode(String url, String label) {
        String lower = url.toLowerCase(Locale.US);
        boolean direct = url.startsWith("https://") && (lower.contains(".m3u8") || lower.contains(".mp4"));
        if (direct) {
            Intent intent = new Intent(this, PlayerActivity.class);
            intent.putExtra(PlayerActivity.EXTRA_URL, url);
            intent.putExtra(PlayerActivity.EXTRA_TITLE, label);
            startActivity(intent);
            return;
        }
        openExternal(url);
    }

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException error) {
            status.setText("Không tìm thấy ứng dụng để mở liên kết.");
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
