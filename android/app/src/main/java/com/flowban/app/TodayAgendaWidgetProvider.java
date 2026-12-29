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
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class TodayAgendaWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String tasksJson = prefs.getString("widget_tasks", "[]");

        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(new Date());

        try {
            JSONArray arr = new JSONArray(tasksJson);
            int todayCount = 0;
            int overdueCount = 0;

            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String status = obj.optString("status", "");
                String dueDate = obj.optString("due_date", "");

                if ("completed".equals(status)) continue;

                if (dueDate.startsWith(today)) {
                    todayCount++;
                } else if (!dueDate.isEmpty() && dueDate.compareTo(today) < 0) {
                    overdueCount++;
                }
            }

            for (int appWidgetId : appWidgetIds) {
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today_agenda);

                views.setTextViewText(R.id.widget_title, "Agenda de Hoje");
                views.setTextViewText(R.id.today_date, new SimpleDateFormat("dd/MM/yyyy", Locale.getDefault()).format(new Date()));

                if (todayCount == 0 && overdueCount == 0) {
                    views.setViewVisibility(R.id.widget_list, android.view.View.GONE);
                    views.setViewVisibility(R.id.widget_empty, android.view.View.VISIBLE);
                    views.setTextViewText(R.id.widget_empty, "Sem compromissos para hoje 🎉");
                } else {
                    views.setViewVisibility(R.id.widget_list, android.view.View.VISIBLE);
                    views.setViewVisibility(R.id.widget_empty, android.view.View.GONE);

                    // Bind list adapter para tarefas de hoje
                    Intent serviceIntent = new Intent(context, TodayAgendaWidgetService.class);
                    serviceIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
                    serviceIntent.setData(Uri.parse(serviceIntent.toUri(Intent.URI_INTENT_SCHEME)));
                    views.setRemoteAdapter(R.id.widget_list, serviceIntent);
                    views.setEmptyView(R.id.widget_list, R.id.widget_empty);
                }

                // Refresh button
                Intent refreshIntent = new Intent(context, WidgetActionReceiver.class);
                refreshIntent.setAction("com.flowban.app.action.REFRESH_WIDGET");
                refreshIntent.putExtra("appWidgetId", appWidgetId);
                refreshIntent.putExtra("widgetType", "today_agenda");
                refreshIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                PendingIntent refreshPending = PendingIntent.getBroadcast(
                    context, appWidgetId, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                views.setOnClickPendingIntent(R.id.btn_refresh, refreshPending);

                // Open app on click
                Intent openIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://calendar"));
                openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                PendingIntent openPending = PendingIntent.getActivity(
                    context, appWidgetId + 1000, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                views.setOnClickPendingIntent(R.id.widget_title, openPending);

                appWidgetManager.updateAppWidget(appWidgetId, views);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        super.onUpdate(context, appWidgetManager, appWidgetIds);
    }
}
