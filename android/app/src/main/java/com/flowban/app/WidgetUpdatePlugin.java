package com.flowban.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetUpdatePlugin")
public class WidgetUpdatePlugin extends Plugin {

    @PluginMethod
    public void updateWidget(PluginCall call) {
        Context context = getContext();

        // Atualiza TODOS os tipos de widget
        updateProviderWidgets(context, TasksWidgetProvider.class);
        updateProviderWidgets(context, PinnedCardWidgetProvider.class);
        updateProviderWidgets(context, TodayAgendaWidgetProvider.class);
        updateProviderWidgets(context, ProgressWidgetProvider.class);
        updateProviderWidgets(context, KanbanWidgetProvider.class);
        updateProviderWidgets(context, AddTaskWidgetProvider.class);

        // Notify ListView para Tasks
        notifyListView(context, TasksWidgetProvider.class, R.id.widget_list);
        // Notify ListView para Today Agenda
        notifyListView(context, TodayAgendaWidgetProvider.class, android.R.id.list);

        call.resolve();
    }

    @PluginMethod
    public void clearWidgetData(PluginCall call) {
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        prefs.edit()
            .remove("widget_tasks")
            .remove("widget_stats_completed")
            .remove("widget_stats_pending")
            .remove("available_projects")
            .remove("pinned_card_data")
            .apply();
        call.resolve();
    }

    @PluginMethod
    public void pinCard(PluginCall call) {
        Context context = getContext();
        String cardData = call.getString("card");

        if (cardData != null) {
            SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            prefs.edit().putString("pinned_card_data", cardData).apply();
        }

        Intent intent = new Intent(context, PinnedCardWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(
            new ComponentName(context, PinnedCardWidgetProvider.class)
        );
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(intent);

        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
            ComponentName myProvider = new ComponentName(context, PinnedCardWidgetProvider.class);
            if (appWidgetManager.isRequestPinAppWidgetSupported()) {
                appWidgetManager.requestPinAppWidget(myProvider, null, null);
            }
        }

        call.resolve();
    }

    private void updateProviderWidgets(Context context, Class<?> providerClass) {
        Intent intent = new Intent(context, providerClass);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(
            new ComponentName(context, providerClass)
        );
        if (ids.length > 0) {
            intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(intent);
        }
    }

    private void notifyListView(Context context, Class<?> providerClass, int viewId) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(
            new ComponentName(context, providerClass)
        );
        if (ids.length > 0) {
            manager.notifyAppWidgetViewDataChanged(ids, viewId);
        }
    }
}
