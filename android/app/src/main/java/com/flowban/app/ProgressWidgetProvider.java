package com.flowban.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class ProgressWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String tasksJson = prefs.getString("widget_tasks", "[]");

        int completed = 0, pending = 0, inProgress = 0;

        try {
            JSONArray arr = new JSONArray(tasksJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String status = obj.optString("status", "");
                if ("completed".equals(status)) {
                    completed++;
                } else if ("in_progress".equals(status)) {
                    inProgress++;
                } else {
                    pending++;
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        int total = completed + pending + inProgress;
        int pct = total > 0 ? (completed * 100) / total : 0;

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_progress);

            views.setTextViewText(R.id.widget_title, "Meu Progresso");
            views.setTextViewText(R.id.text_progress_percent, pct + "%");
            views.setTextViewText(R.id.text_progress_label, "de conclusão");
            views.setTextViewText(R.id.text_completed_count, String.valueOf(completed));
            views.setTextViewText(R.id.text_pending_count, String.valueOf(pending));
            views.setTextViewText(R.id.text_inprogress_count, String.valueOf(inProgress));

            views.setProgressBar(R.id.progress_completed, 100, pct, false);
            int pendingPct = total > 0 ? (pending * 100) / total : 0;
            views.setProgressBar(R.id.progress_pending, 100, pendingPct, false);
            int inProgressPct = total > 0 ? (inProgress * 100) / total : 0;
            views.setProgressBar(R.id.progress_inprogress, 100, inProgressPct, false);

            // Refresh button
            Intent refreshIntent = new Intent(context, WidgetActionReceiver.class);
            refreshIntent.setAction("com.flowban.app.action.REFRESH_WIDGET");
            refreshIntent.putExtra("appWidgetId", appWidgetId);
            refreshIntent.putExtra("widgetType", "progress");
            refreshIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent refreshPending = PendingIntent.getBroadcast(
                context, appWidgetId, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.btn_refresh, refreshPending);

            // Open dashboard
            Intent openIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard"));
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent openPending = PendingIntent.getActivity(
                context, appWidgetId + 1000, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_title, openPending);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
        super.onUpdate(context, appWidgetManager, appWidgetIds);
    }
}
