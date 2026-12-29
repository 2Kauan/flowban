package com.flowban.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;

public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent != null && "android.intent.action.BOOT_COMPLETED".equals(intent.getAction())) {
            // Re-agenda atualizações periódicas após reinicialização
            androidx.work.WorkManager.getInstance(context)
                .enqueueUniquePeriodicWork(
                    "FlowBanWidgetUpdate",
                    androidx.work.ExistingPeriodicWorkPolicy.UPDATE,
                    new androidx.work.PeriodicWorkRequest.Builder(
                        WidgetUpdateWorker.class,
                        30, java.util.concurrent.TimeUnit.MINUTES
                    ).build()
                );

            // Atualiza todos os widgets imediatamente após boot
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            Class<?>[] providers = {
                TasksWidgetProvider.class,
                PinnedCardWidgetProvider.class,
                TodayAgendaWidgetProvider.class,
                ProgressWidgetProvider.class,
                KanbanWidgetProvider.class,
                AddTaskWidgetProvider.class
            };
            for (Class<?> provider : providers) {
                int[] ids = manager.getAppWidgetIds(new ComponentName(context, provider));
                if (ids.length > 0) {
                    Intent updateIntent = new Intent(context, provider);
                    updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
                    updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
                    context.sendBroadcast(updateIntent);
                }
            }

            // Limpa dados se não houver sessão válida
            SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            // Os dados do widget são mantidos, mas a validação de sessão ocorre no app
        }
    }
}
