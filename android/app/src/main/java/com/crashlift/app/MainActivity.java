package com.crashlift.app;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.annotation.Nullable;

import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private long pendingApkDownloadId = -1L;
    @Nullable
    private BroadcastReceiver apkDownloadReceiver = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        wireApkAutoInstall();
    }

    private void wireApkAutoInstall() {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) return;
        tuneWebViewForPerformance(webView);

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            String safeUrl = url == null ? "" : url.trim();
            String safeMime = mimeType == null ? "" : mimeType.toLowerCase(Locale.US);
            String lowerUrl = safeUrl.toLowerCase(Locale.US);
            boolean looksLikeApk = lowerUrl.endsWith(".apk")
                || lowerUrl.contains(".apk?")
                || safeMime.contains("application/vnd.android.package-archive");
            if (!looksLikeApk) return;
            enqueueApkDownload(safeUrl, contentDisposition, userAgent);
        });

        if (apkDownloadReceiver != null) return;
        apkDownloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (!DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
                long doneId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (doneId <= 0 || doneId != pendingApkDownloadId) return;
                pendingApkDownloadId = -1L;
                openDownloadedApkInstaller(doneId);
            }
        };
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(apkDownloadReceiver, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(apkDownloadReceiver, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE));
        }
    }

    private void tuneWebViewForPerformance(WebView webView) {
        try {
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            webView.setScrollBarStyle(View.SCROLLBARS_OUTSIDE_OVERLAY);
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                settings.setLoadsImagesAutomatically(true);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    settings.setSafeBrowsingEnabled(true);
                }
            }
        } catch (Exception ignored) {
            // Keep app running with default settings if any tuning call is unsupported.
        }
    }

    private void enqueueApkDownload(String url, String contentDisposition, String userAgent) {
        if (url == null || url.trim().isEmpty()) return;
        DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        if (manager == null) return;
        String fileName = URLUtil.guessFileName(url, contentDisposition, "application/vnd.android.package-archive");
        if (fileName == null || fileName.trim().isEmpty() || !fileName.toLowerCase(Locale.US).endsWith(".apk")) {
            fileName = "crashlift-update.apk";
        }

        try {
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setMimeType("application/vnd.android.package-archive");
            req.setTitle("CrashLift update");
            req.setDescription("Preparing secure update...");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setAllowedOverMetered(true);
            req.setAllowedOverRoaming(true);
            if (userAgent != null && !userAgent.isEmpty()) {
                req.addRequestHeader("User-Agent", userAgent);
            }
            req.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, fileName);
            pendingApkDownloadId = manager.enqueue(req);
        } catch (Exception ignored) {
            // Fail silently: web fallback will still be available.
        }
    }

    private void openDownloadedApkInstaller(long downloadId) {
        DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        if (manager == null) return;
        Uri apkUri;
        try {
            apkUri = manager.getUriForDownloadedFile(downloadId);
        } catch (Exception err) {
            apkUri = null;
        }
        if (apkUri == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent settingsIntent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getPackageName())
                );
                settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(settingsIntent);
                Toast.makeText(this, "Allow app installs for CrashLift, then install the downloaded update.", Toast.LENGTH_LONG).show();
            } catch (Exception ignored) {
                // fall through
            }
            return;
        }

        try {
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(installIntent);
        } catch (Exception ignored) {
            // No-op: user can still install from notification/downloads.
        }
    }

    @Override
    public void onDestroy() {
        if (apkDownloadReceiver != null) {
            try {
                unregisterReceiver(apkDownloadReceiver);
            } catch (Exception ignored) {
                // no-op
            }
            apkDownloadReceiver = null;
        }
        super.onDestroy();
    }
}
