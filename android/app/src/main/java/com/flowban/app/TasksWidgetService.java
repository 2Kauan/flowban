package com.flowban.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

public class TasksWidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        int appWidgetId = intent.getIntExtra(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        );
        return new TasksWidgetFactory(this.getApplicationContext(), appWidgetId);
    }
}

class TasksWidgetFactory implements RemoteViewsService.RemoteViewsFactory {
    private Context context;
    private int appWidgetId;
    private List<TaskItem> tasksList = new ArrayList<>();

    public TasksWidgetFactory(Context context, int appWidgetId) {
        this.context = context;
        this.appWidgetId = appWidgetId;
    }

    private void loadTasksFromPrefs() {
        tasksList.clear();
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);

        String type = prefs.getString("widget_config_" + appWidgetId + "_type", "list_all");
        String projectId = prefs.getString("widget_config_" + appWidgetId + "_project", "all");
        int maxItems = prefs.getInt("widget_config_" + appWidgetId + "_max", 10);

        String tasksJson = prefs.getString("widget_tasks", "[]");
        try {
            JSONArray arr = new JSONArray(tasksJson);
            int count = 0;
            for (int i = 0; i < arr.length(); i++) {
                if (count >= maxItems) break;

                JSONObject obj = arr.getJSONObject(i);

                String cardProjId = obj.optString("projectId", "");
                if (!"all".equals(projectId) && !projectId.equals(cardProjId)) {
                    continue;
                }

                String status = obj.optString("status", "");
                boolean isFavorite = obj.optBoolean("favorite", false);
                if ("list_overdue".equals(type) && !"overdue".equals(status)) continue;
                if ("list_progress".equals(type) && !"in_progress".equals(status)) continue;
                if ("list_completed".equals(type) && !"completed".equals(status)) continue;
                if ("list_favorites".equals(type) && !isFavorite) continue;

                tasksList.add(new TaskItem(
                    obj.optString("id", ""),
                    obj.optString("title", "Sem título"),
                    obj.optString("priority", "low"),
                    cardProjId,
                    status
                ));
                count++;
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onCreate() {
        loadTasksFromPrefs();
    }

    @Override
    public void onDataSetChanged() {
        loadTasksFromPrefs();
    }

    @Override
    public void onDestroy() {
        tasksList.clear();
    }

    @Override
    public int getCount() {
        return tasksList.size();
    }

    @Override
    public RemoteViews getViewAt(int position) {
        if (position >= tasksList.size()) return null;
        TaskItem item = tasksList.get(position);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_task_item);
        views.setTextViewText(R.id.item_title, item.title);

        // Prioridade dot
        int dotRes = R.drawable.priority_dot_low;
        switch (item.priority) {
            case "medium": dotRes = R.drawable.priority_dot_medium; break;
            case "high": dotRes = R.drawable.priority_dot_high; break;
            case "urgent": dotRes = R.drawable.priority_dot_urgent; break;
        }
        views.setImageViewResource(R.id.item_priority_dot, dotRes);

        // Checkbox - concluir/reabrir tarefa
        boolean isCompleted = "completed".equals(item.status);
        Intent toggleIntent = new Intent(context, WidgetActionReceiver.class);
        toggleIntent.setAction("com.flowban.app.action.TOGGLE_TASK");
        toggleIntent.putExtra("taskId", item.id);
        toggleIntent.putExtra("completed", !isCompleted);
        toggleIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent togglePending = PendingIntent.getBroadcast(
            context, appWidgetId * 1000 + position, toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.item_checkbox, togglePending);

        // Click para abrir tarefa/projeto
        Intent fillInIntent = new Intent();
        String deepLink = "com.flowban.app://dashboard";
        if (item.projectId != null && !item.projectId.isEmpty()) {
            deepLink = "com.flowban.app://project/" + item.projectId;
        }
        fillInIntent.setData(Uri.parse(deepLink));
        views.setOnClickFillInIntent(R.id.item_title, fillInIntent);

        return views;
    }

    @Override
    public RemoteViews getLoadingView() {
        return null;
    }

    @Override
    public int getViewTypeCount() {
        return 1;
    }

    @Override
    public long getItemId(int position) {
        return position;
    }

    @Override
    public boolean hasStableIds() {
        return true;
    }

    static class TaskItem {
        String id;
        String title;
        String priority;
        String projectId;
        String status;

        TaskItem(String id, String title, String priority, String projectId, String status) {
            this.id = id;
            this.title = title;
            this.priority = priority;
            this.projectId = projectId;
            this.status = status;
        }
    }
}
