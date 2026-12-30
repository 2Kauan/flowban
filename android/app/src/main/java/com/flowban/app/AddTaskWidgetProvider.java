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

public class AddTaskWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String projectsJson = prefs.getString("available_projects", "[]");

        String projectLabel = "Selecionar projeto";
        String projectId = "";

        try {
            JSONArray arr = new JSONArray(projectsJson);
            if (arr.length() > 0) {
                JSONObject first = arr.getJSONObject(0);
                projectLabel = first.optString("name", "Selecionar projeto");
                projectId = first.optString("id", "");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_add_task);
            views.setTextViewText(R.id.widget_title, "Nova Tarefa");
            views.setTextViewText(R.id.task_project_select, projectLabel);

            // Salva projectId selecionado como tag para uso no receiver
            // (usando extra no intent do botão criar)

            // Criar tarefa
            Intent createIntent = new Intent(context, WidgetActionReceiver.class);
            createIntent.setAction("com.flowban.app.action.CREATE_TASK");
            createIntent.putExtra("appWidgetId", appWidgetId);
            createIntent.putExtra("projectId", projectId);
            createIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent createPending = PendingIntent.getBroadcast(
                context, appWidgetId, createIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.btn_create_task, createPending);

            // Cancelar
            Intent cancelIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("com.flowban.app://dashboard"));
            cancelIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent cancelPending = PendingIntent.getActivity(
                context, appWidgetId + 1000, cancelIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.btn_cancel, cancelPending);

            // Prioridade baixa
            Intent pLow = new Intent(context, WidgetActionReceiver.class);
            pLow.setAction("com.flowban.app.action.SET_PRIORITY");
            pLow.putExtra("appWidgetId", appWidgetId);
            pLow.putExtra("priority", "low");
            pLow.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent pLowPending = PendingIntent.getBroadcast(
                context, appWidgetId + 2000, pLow, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.priority_low, pLowPending);

            // Prioridade média
            Intent pMed = new Intent(context, WidgetActionReceiver.class);
            pMed.setAction("com.flowban.app.action.SET_PRIORITY");
            pMed.putExtra("appWidgetId", appWidgetId);
            pMed.putExtra("priority", "medium");
            pMed.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent pMedPending = PendingIntent.getBroadcast(
                context, appWidgetId + 2001, pMed, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.priority_medium, pMedPending);

            // Prioridade alta
            Intent pHigh = new Intent(context, WidgetActionReceiver.class);
            pHigh.setAction("com.flowban.app.action.SET_PRIORITY");
            pHigh.putExtra("appWidgetId", appWidgetId);
            pHigh.putExtra("priority", "high");
            pHigh.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent pHighPending = PendingIntent.getBroadcast(
                context, appWidgetId + 2002, pHigh, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.priority_high, pHighPending);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
        super.onUpdate(context, appWidgetManager, appWidgetIds);
    }
}
