package com.flowban.app;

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

public class TodayAgendaWidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        int appWidgetId = intent.getIntExtra(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        );
        return new TodayAgendaWidgetFactory(this.getApplicationContext(), appWidgetId);
    }
}

class TodayAgendaWidgetFactory implements RemoteViewsService.RemoteViewsFactory {
    private Context context;
    private int appWidgetId;
    private List<AgendaItem> items = new ArrayList<>();

    public TodayAgendaWidgetFactory(Context context, int appWidgetId) {
        this.context = context;
        this.appWidgetId = appWidgetId;
    }

    private void loadTasks() {
        items.clear();
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String tasksJson = prefs.getString("widget_tasks", "[]");

        String today = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.getDefault()).format(new java.util.Date());

        try {
            JSONArray arr = new JSONArray(tasksJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String status = obj.optString("status", "");
                String dueDate = obj.optString("due_date", "");

                if ("completed".equals(status)) continue;
                if (!dueDate.startsWith(today)) continue;

                items.add(new AgendaItem(
                    obj.optString("id", ""),
                    obj.optString("title", "Sem título"),
                    obj.optString("priority", "medium"),
                    obj.optString("due_date", ""),
                    obj.optString("projectId", "")
                ));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onCreate() { loadTasks(); }

    @Override
    public void onDataSetChanged() { loadTasks(); }

    @Override
    public void onDestroy() { items.clear(); }

    @Override
    public int getCount() { return items.size(); }

    @Override
    public RemoteViews getViewAt(int position) {
        if (position >= items.size()) return null;
        AgendaItem item = items.get(position);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_task_item);
        views.setTextViewText(R.id.item_title, item.title);
        views.setTextViewText(R.id.item_project, item.projectId);

        // Prioridade dot
        int dotRes = R.drawable.priority_dot_medium;
        switch (item.priority) {
            case "low": dotRes = R.drawable.priority_dot_low; break;
            case "high": dotRes = R.drawable.priority_dot_high; break;
            case "urgent": dotRes = R.drawable.priority_dot_urgent; break;
        }
        views.setImageViewResource(R.id.item_priority_dot, dotRes);

        // Click to open task
        Intent fillIn = new Intent();
        String deepLink = "com.flowban.app://dashboard";
        if (item.projectId != null && !item.projectId.isEmpty()) {
            deepLink = "com.flowban.app://project/" + item.projectId;
        }
        fillIn.setData(Uri.parse(deepLink));
        views.setOnClickFillInIntent(R.id.item_title, fillIn);

        return views;
    }

    @Override
    public RemoteViews getLoadingView() { return null; }

    @Override
    public int getViewTypeCount() { return 1; }

    @Override
    public long getItemId(int position) { return position; }

    @Override
    public boolean hasStableIds() { return true; }

    static class AgendaItem {
        String id, title, priority, dueDate, projectId;
        AgendaItem(String id, String title, String priority, String dueDate, String projectId) {
            this.id = id; this.title = title; this.priority = priority;
            this.dueDate = dueDate; this.projectId = projectId;
        }
    }
}
