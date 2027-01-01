package com.yushichivnllc.tanime;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Typeface;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Native home, category, and search screen. */
public class MainActivity extends Activity {
    private LinearLayout movieList;
    private ProgressBar loading;
    private TextView status;
    private EditText searchInput;
    private int requestId = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        movieList = findViewById(R.id.movie_list);
        loading = findViewById(R.id.loading);
        status = findViewById(R.id.status);
        searchInput = findViewById(R.id.search_input);

        findViewById(R.id.search_button).setOnClickListener(view -> search());
        findViewById(R.id.home_button).setOnClickListener(view -> load("/films/phim-moi-cap-nhat?page=1"));
        findViewById(R.id.series_button).setOnClickListener(view -> load("/films/danh-sach/phim-bo?page=1"));
        findViewById(R.id.cartoons_button).setOnClickListener(view -> load("/films/danh-sach/hoat-hinh?page=1"));
        searchInput.setOnEditorActionListener((view, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                search();
                return true;
            }
            return false;
        });

        load("/films/phim-moi-cap-nhat?page=1");
    }

    private void search() {
        String keyword = searchInput.getText().toString().trim();
        if (keyword.isEmpty()) {
            status.setText("Nhập tên phim để tìm kiếm.");
            return;
        }
        load("/films/search?keyword=" + ApiClient.encode(keyword) + "&page=1");
    }

    private void load(String path) {
        final int currentRequest = ++requestId;
        loading.setVisibility(View.VISIBLE);
        status.setText("Đang tải phim…");
        movieList.removeAllViews();

        ApiClient.getAsync(path, new ApiClient.Callback() {
            @Override
            public void onSuccess(JSONObject payload) {
                if (currentRequest != requestId || isDestroyed()) return;
                loading.setVisibility(View.GONE);
                showMovies(ApiClient.items(payload));
            }

            @Override
            public void onError(String message) {
                if (currentRequest != requestId || isDestroyed()) return;
                loading.setVisibility(View.GONE);
                status.setText(message + "\nNhấn Phim mới để thử lại.");
            }
        });
    }

    private void showMovies(JSONArray items) {
        if (items.length() == 0) {
            status.setText("Không tìm thấy phim.");
            return;
        }

        status.setText(items.length() + " phim");
        for (int index = 0; index < items.length(); index++) {
            JSONObject raw = items.optJSONObject(index);
            if (raw == null) continue;
            Movie movie = Movie.fromJson(raw);
            if (movie.slug.isEmpty()) continue;
            movieList.addView(createMovieRow(movie));
        }
        if (movieList.getChildCount() == 0) status.setText("Dữ liệu phim không hợp lệ.");
    }

    private LinearLayout createMovieRow(Movie movie) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(10), dp(10), dp(10), dp(10));
        row.setBackgroundResource(R.drawable.movie_row_background);
        row.setClickable(true);
        row.setFocusable(true);
        row.setOnClickListener(view -> openMovie(movie));

        LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        rowParams.setMargins(0, 0, 0, dp(10));
        row.setLayoutParams(rowParams);

        ImageView poster = new ImageView(this);
        poster.setScaleType(ImageView.ScaleType.CENTER_CROP);
        poster.setImageResource(R.drawable.poster_placeholder);
        poster.setContentDescription(movie.name);
        LinearLayout.LayoutParams posterParams = new LinearLayout.LayoutParams(dp(96), dp(144));
        posterParams.setMarginEnd(dp(12));
        row.addView(poster, posterParams);
        ImageLoader.load(poster, movie.posterUrl.isEmpty() ? movie.thumbUrl : movie.posterUrl);

        LinearLayout textColumn = new LinearLayout(this);
        textColumn.setOrientation(LinearLayout.VERTICAL);
        textColumn.setGravity(Gravity.CENTER_VERTICAL);
        textColumn.addView(makeText(movie.name, 18, 0xFF171716, true));
        textColumn.addView(makeText(movie.originName, 13, 0xFF66665F, false));
        textColumn.addView(makeText(metaFor(movie), 13, 0xFF66665F, false));
        row.addView(textColumn, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        return row;
    }

    private TextView makeText(String value, float size, int color, boolean bold) {
        TextView text = new TextView(this);
        text.setText(value == null || value.isEmpty() ? " " : value);
        text.setTextSize(size);
        text.setTextColor(color);
        text.setMaxLines(3);
        text.setEllipsize(TextUtils.TruncateAt.END);
        if (bold) text.setTypeface(Typeface.DEFAULT_BOLD);
        return text;
    }

    private String metaFor(Movie movie) {
        List<String> parts = new ArrayList<>();
        if (!movie.year.isEmpty()) parts.add(movie.year);
        if (!movie.quality.isEmpty()) parts.add(movie.quality);
        if (!movie.language.isEmpty()) parts.add(movie.language);
        if (!movie.episodeCurrent.isEmpty()) parts.add(movie.episodeCurrent);
        return parts.isEmpty() ? "Nguồn C" : TextUtils.join(" · ", parts);
    }

    private void openMovie(Movie movie) {
        Intent intent = new Intent(this, MovieDetailActivity.class);
        intent.putExtra(MovieDetailActivity.EXTRA_SLUG, movie.slug);
        intent.putExtra(MovieDetailActivity.EXTRA_TITLE, movie.name);
        startActivity(intent);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
