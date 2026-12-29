package com.flowban.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

public class RemoteViewsViewsHelper {
    public static void updateWidgetInstance(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String widgetType = prefs.getString("widget_config_" + appWidgetId + "_type", "list_all");

        int layoutId = R.layout.widget_tasks_list;
        if ("quick_actions".equals(widgetType)) {
            layoutId = R.layout.widget_quick_actions_layout;
        } else if ("productivity_summary".equals(widgetType)) {
            layoutId = R.layout.widget_progress;
        }

        RemoteViews views = new RemoteViews(context.getPackageName(), layoutId);

        if ("quick_actions".equals(widgetType)) {
            setupQuickActions(context, views, appWidgetId);
        } else if ("productivity_summary".equals(widgetType)) {
            setupProductivity(context, views, prefs);
        } else {
            setupListWidget(context, views, appWidgetId, widgetType);
        }

        appWidgetManager.updateAppWidget(appWidgetId, views);
        if (!"quick_actions".equals(widgetType) && !"productivity_summary".equals(widgetType)) {
            appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetId, R.id.widget_list);
        }
    }

    private static void setupQuickActions(Context context, RemoteViews views, int appWidgetId) {
        Intent addIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard?action=new_task"));
        addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.btn_action_new_task, PendingIntent.getActivity(
            context, appWidgetId * 10 + 1, addIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        ));

        Intent searchIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard?action=search"));
        searchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.btn_action_search, PendingIntent.getActivity(
            context, appWidgetId * 10 + 2, searchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        ));

        Intent calIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://calendar"));
        calIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.btn_action_calendar, PendingIntent.getActivity(
            context, appWidgetId * 10 + 3, calIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        ));

        Intent dashIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard"));
        dashIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.btn_action_dashboard, PendingIntent.getActivity(
            context, appWidgetId * 10 + 4, dashIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        ));
    }

    private static void setupProductivity(Context context, RemoteViews views, SharedPreferences prefs) {
        int completed = 0, pending = 0;
        try {
            String compStr = prefs.getString("widget_stats_completed", "0");
            completed = Integer.parseInt(compStr);
        } catch (Exception e) {
            completed = prefs.getInt("widget_stats_completed", 0);
        }
        try {
            String pendStr = prefs.getString("widget_stats_pending", "0");
            pending = Integer.parseInt(pendStr);
        } catch (Exception e) {
            pending = prefs.getInt("widget_stats_pending", 0);
        }

        int total = completed + pending;
        int progress = total > 0 ? (completed * 100) / total : 0;

        views.setTextViewText(R.id.text_completed_count, String.valueOf(completed));
        views.setTextViewText(R.id.text_pending_count, String.valueOf(pending));
        views.setTextViewText(R.id.text_progress_percent, progress + "%");
        views.setProgressBar(R.id.widget_progress_bar, 100, progress, false);
    }

    private static void setupListWidget(Context context, RemoteViews views, int appWidgetId, String widgetType) {
        String title = "Minhas Tarefas";
        if ("list_overdue".equals(widgetType)) title = "Tarefas Atrasadas";
        else if ("list_progress".equals(widgetType)) title = "Em Andamento";
        else if ("list_completed".equals(widgetType)) title = "Tarefas Concluídas";
        else if ("list_favorites".equals(widgetType)) title = "Tarefas Favoritas";

        views.setTextViewText(R.id.widget_title, title);

        // Bind the ListView adapter service
        Intent serviceIntent = new Intent(context, TasksWidgetService.class);
        serviceIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
        serviceIntent.setData(Uri.parse(serviceIntent.toUri(Intent.URI_INTENT_SCHEME)));
        views.setRemoteAdapter(R.id.widget_list, serviceIntent);
        views.setEmptyView(R.id.widget_list, R.id.widget_empty);

        // Add task button
        Intent addIntent = new Intent(Intent.ACTION_VIEW);
        addIntent.setData(Uri.parse("com.flowban.app://dashboard?action=new_task"));
        addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent addPendingIntent = PendingIntent.getActivity(
            context, appWidgetId * 100, addIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_add_task, addPendingIntent);

        // Refresh button
        Intent refreshIntent = new Intent(context, WidgetActionReceiver.class);
        refreshIntent.setAction("com.flowban.app.action.REFRESH_WIDGET");
        refreshIntent.putExtra("appWidgetId", appWidgetId);
        refreshIntent.putExtra("widgetType", "tasks");
        refreshIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent refreshPending = PendingIntent.getBroadcast(
            context, appWidgetId * 100 + 50, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_refresh, refreshPending);

        // Click Intent Template for list items (usando FLAG_IMMUTABLE para segurança no Android 12+)
        Intent clickIntent = new Intent(Intent.ACTION_VIEW);
        clickIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent clickPendingIntent = PendingIntent.getActivity(
            context, appWidgetId * 100 + 1, clickIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setPendingIntentTemplate(R.id.widget_list, clickPendingIntent);
    }
}
