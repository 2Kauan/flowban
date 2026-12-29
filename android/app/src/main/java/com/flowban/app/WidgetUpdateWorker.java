package com.flowban.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import org.json.JSONArray;
import org.json.JSONObject;

public class WidgetUpdateWorker extends Worker {

    public WidgetUpdateWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);

        // Verifica se há tarefas pendentes para notificar
        String tasksJson = prefs.getString("widget_tasks", "[]");
        int pendingCount = 0;

        try {
            JSONArray arr = new JSONArray(tasksJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String status = obj.optString("status", "");
                if (!"completed".equals(status)) {
                    pendingCount++;
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        // Atualiza todos os widgets
        android.appwidget.AppWidgetManager manager = android.appwidget.AppWidgetManager.getInstance(context);

        // TasksWidgetProvider
        int[] taskIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, TasksWidgetProvider.class)
        );
        if (taskIds.length > 0) {
            Intent intent = new Intent(context, TasksWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, taskIds);
            context.sendBroadcast(intent);
        }

        // PinnedCardWidgetProvider
        int[] cardIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, PinnedCardWidgetProvider.class)
        );
        if (cardIds.length > 0) {
            Intent intent = new Intent(context, PinnedCardWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, cardIds);
            context.sendBroadcast(intent);
        }

        // TodayAgendaWidgetProvider
        int[] agendaIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, TodayAgendaWidgetProvider.class)
        );
        if (agendaIds.length > 0) {
            Intent intent = new Intent(context, TodayAgendaWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, agendaIds);
            context.sendBroadcast(intent);
        }

        // ProgressWidgetProvider
        int[] progressIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, ProgressWidgetProvider.class)
        );
        if (progressIds.length > 0) {
            Intent intent = new Intent(context, ProgressWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, progressIds);
            context.sendBroadcast(intent);
        }

        // KanbanWidgetProvider
        int[] kanbanIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, KanbanWidgetProvider.class)
        );
        if (kanbanIds.length > 0) {
            Intent intent = new Intent(context, KanbanWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, kanbanIds);
            context.sendBroadcast(intent);
        }

        // AddTaskWidgetProvider
        int[] addTaskIds = manager.getAppWidgetIds(
            new android.content.ComponentName(context, AddTaskWidgetProvider.class)
        );
        if (addTaskIds.length > 0) {
            Intent intent = new Intent(context, AddTaskWidgetProvider.class);
            intent.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, addTaskIds);
            context.sendBroadcast(intent);
        }

        return Result.success();
    }
}
