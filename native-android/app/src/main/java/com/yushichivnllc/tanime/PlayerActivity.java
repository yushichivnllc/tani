package com.yushichivnllc.tanime;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.MediaController;
import android.widget.TextView;
import android.widget.VideoView;

/** Native media player for direct HLS/MP4 URLs. */
public class PlayerActivity extends Activity {
    public static final String EXTRA_URL = "stream_url";
    public static final String EXTRA_TITLE = "stream_title";

    private VideoView videoView;
    private TextView status;
    private String streamUrl = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_player);

        videoView = findViewById(R.id.video_view);
        status = findViewById(R.id.player_status);
        TextView title = findViewById(R.id.player_title);
        Button external = findViewById(R.id.player_external);

        streamUrl = getIntent().getStringExtra(EXTRA_URL);
        String streamTitle = getIntent().getStringExtra(EXTRA_TITLE);
        title.setText(streamTitle == null || streamTitle.isEmpty() ? "T-ANIME" : streamTitle);
        external.setOnClickListener(view -> openExternal());

        if (streamUrl == null || !(streamUrl.startsWith("https://") || streamUrl.startsWith("http://"))) {
            status.setText("Liên kết phát không hợp lệ.");
            return;
        }

        MediaController controller = new MediaController(this);
        videoView.setMediaController(controller);
        videoView.setOnPreparedListener(player -> {
            status.setText("Đang phát");
            videoView.start();
        });
        videoView.setOnErrorListener((player, what, extra) -> {
            status.setText("Không thể phát trực tiếp. Hãy dùng nút mở bằng ứng dụng khác.");
            return true;
        });
        videoView.setVideoURI(Uri.parse(streamUrl));
        videoView.requestFocus();
        status.setText("Đang chuẩn bị phát…");
    }

    private void openExternal() {
        if (streamUrl == null || streamUrl.isEmpty()) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(streamUrl)));
        } catch (ActivityNotFoundException error) {
            status.setText("Không tìm thấy ứng dụng để mở liên kết.");
        }
    }

    @Override
    protected void onDestroy() {
        if (videoView != null) videoView.stopPlayback();
        super.onDestroy();
    }
}
