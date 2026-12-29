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

public class KanbanWidgetProvider extends AppWidgetProvider {

    private static final String[] COLUMN_TITLES = {"A Fazer", "Fazendo", "Revisão", "Concluído"};
    private static final String[] COLUMN_STATUSES = {"todo", "in_progress", "review", "completed"};

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String tasksJson = prefs.getString("widget_tasks", "[]");

        int[] columnCounts = new int[COLUMN_STATUSES.length];

        try {
            JSONArray arr = new JSONArray(tasksJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String status = obj.optString("status", "todo");
                for (int j = 0; j < COLUMN_STATUSES.length; j++) {
                    if (COLUMN_STATUSES[j].equals(status)) {
                        columnCounts[j]++;
                        break;
                    }
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_kanban);
            views.setTextViewText(R.id.widget_title, "Meu Kanban");

            // Monta a visualização das colunas dinamicamente
            // Como RemoteViews não suporta adicionar views dinamicamente facilmente,
            // usamos uma abordagem simplificada com texto resumido
            StringBuilder summary = new StringBuilder();
            for (int j = 0; j < COLUMN_TITLES.length; j++) {
                if (j > 0) summary.append("  |  ");
                summary.append(COLUMN_TITLES[j]).append(": ").append(columnCounts[j]);
            }

            // Título com resumo
            views.setTextViewText(R.id.widget_title, summary.toString());

            // Open board
            Intent openIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard"));
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent openPending = PendingIntent.getActivity(
                context, appWidgetId, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_title, openPending);
            views.setOnClickPendingIntent(R.id.btn_open_board, openPending);

            // Refresh button (via action receiver)
            Intent refreshIntent = new Intent(context, WidgetActionReceiver.class);
            refreshIntent.setAction("com.flowban.app.action.REFRESH_WIDGET");
            refreshIntent.putExtra("appWidgetId", appWidgetId);
            refreshIntent.putExtra("widgetType", "kanban");
            refreshIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent refreshPending = PendingIntent.getBroadcast(
                context, appWidgetId + 500, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.btn_refresh, refreshPending);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
        super.onUpdate(context, appWidgetManager, appWidgetIds);
    }
}
