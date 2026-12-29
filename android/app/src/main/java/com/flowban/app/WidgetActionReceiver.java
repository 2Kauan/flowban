package com.flowban.app;

import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;

public class WidgetActionReceiver extends BroadcastReceiver {

    private static final String PREFS = "CapacitorStorage";
    private static final String KEY_TASKS = "widget_tasks";
    private static final String KEY_PENDING_PRIORITY = "widget_pending_priority";
    private static final String KEY_PENDING_TITLE = "widget_pending_title";
    private static final String KEY_PENDING_PROJECT = "widget_pending_project";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;

        String action = intent.getAction();
        int appWidgetId = intent.getIntExtra("appWidgetId", -1);

        switch (action) {
            case "com.flowban.app.action.REFRESH_WIDGET":
                refreshWidget(context, appWidgetId, intent.getStringExtra("widgetType"));
                break;

            case "com.flowban.app.action.TOGGLE_TASK":
                String taskId = intent.getStringExtra("taskId");
                boolean completed = intent.getBooleanExtra("completed", false);
                toggleTaskCompletion(context, taskId, completed);
                break;

            case "com.flowban.app.action.CREATE_TASK":
                String projectId = intent.getStringExtra("projectId");
                savePendingTaskData(context, null, null, projectId);
                openApp(context, "com.flowban.app://dashboard?action=new_task");
                break;

            case "com.flowban.app.action.SET_PRIORITY":
                String priority = intent.getStringExtra("priority");
                savePendingPriority(context, priority);
                openApp(context, "com.flowban.app://dashboard?action=new_task");
                break;

            case "com.flowban.app.action.OPEN_APP":
                String deepLink = intent.getStringExtra("deepLink");
                openApp(context, deepLink != null ? deepLink : "com.flowban.app://dashboard");
                break;
        }
    }

    private void refreshWidget(Context context, int appWidgetId, String widgetType) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids;
        if (appWidgetId != -1) {
            ids = new int[]{appWidgetId};
        } else {
            ids = manager.getAppWidgetIds(new ComponentName(context, getProviderClass(widgetType)));
        }

        Intent updateIntent = new Intent(context, getProviderClass(widgetType));
        updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(updateIntent);

        if (manager != null && ids.length > 0) {
            manager.notifyAppWidgetViewDataChanged(ids, android.R.id.list);
        }
    }

    private void toggleTaskCompletion(Context context, String taskId, boolean completed) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String tasksJson = prefs.getString(KEY_TASKS, "[]");

        try {
            JSONArray arr = new JSONArray(tasksJson);
            JSONArray updated = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                if (taskId.equals(obj.optString("id", ""))) {
                    obj.put("status", completed ? "completed" : "todo");
                }
                updated.put(obj);
            }
            prefs.edit().putString(KEY_TASKS, updated.toString()).apply();
        } catch (Exception e) {
            e.printStackTrace();
        }

        // Notifica todos os widgets para atualizar
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, TasksWidgetProvider.class));
        Intent updateIntent = new Intent(context, TasksWidgetProvider.class);
        updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(updateIntent);

        // Também notifica o plugin Capacitor para que o React saiba
        Intent capIntent = new Intent("com.flowban.app.action.TASK_UPDATED");
        capIntent.putExtra("taskId", taskId);
        capIntent.putExtra("completed", completed);
        context.sendBroadcast(capIntent);
    }

    private void savePendingTaskData(Context context, String title, String description, String projectId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        if (title != null) editor.putString(KEY_PENDING_TITLE, title);
        if (description != null) editor.putString("widget_pending_description", description);
        if (projectId != null) editor.putString(KEY_PENDING_PROJECT, projectId);
        editor.apply();
    }

    private void savePendingPriority(Context context, String priority) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_PENDING_PRIORITY, priority).apply();
    }

    private void openApp(Context context, String deepLink) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(deepLink));
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        context.startActivity(intent);
    }

    private Class getProviderClass(String widgetType) {
        switch (widgetType) {
            case "today_agenda": return TodayAgendaWidgetProvider.class;
            case "progress": return ProgressWidgetProvider.class;
            case "kanban": return KanbanWidgetProvider.class;
            case "add_task": return AddTaskWidgetProvider.class;
            default: return TasksWidgetProvider.class;
        }
    }
}
