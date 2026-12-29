package com.flowban.app;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.startup.Initializer;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import java.util.concurrent.TimeUnit;

public class WidgetWorkManagerInitializer implements Initializer<WorkManager> {

    @Override
    public WorkManager create(Context context) {
        WorkManager workManager = WorkManager.getInstance(context);

        // Agenda atualização periódica dos widgets a cada 30 minutos
        PeriodicWorkRequest widgetUpdateRequest = new PeriodicWorkRequest.Builder(
            WidgetUpdateWorker.class,
            30, TimeUnit.MINUTES
        )
        .build();

        workManager.enqueueUniquePeriodicWork(
            "FlowBanWidgetUpdate",
            ExistingPeriodicWorkPolicy.UPDATE,
            widgetUpdateRequest
        );

        return workManager;
    }
}
