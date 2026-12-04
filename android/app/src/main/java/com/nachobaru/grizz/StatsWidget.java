package com.nachobaru.grizz;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget "Grizz · Hoy": último peso y hábitos hechos hoy. */
public class StatsWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, StatsWidget.class));
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static RemoteViews build(Context c) {
        JSONObject d = WidgetData.read(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_stats);

        JSONObject w = d.optJSONObject("weight");
        if (w != null) {
            v.setTextViewText(R.id.weight_value, w.optString("value", "–"));
            v.setTextViewText(R.id.weight_sub, w.optString("sub", ""));
        } else {
            v.setTextViewText(R.id.weight_value, "–");
            v.setTextViewText(R.id.weight_sub, d.length() == 0 ? "Abre Grizz para empezar" : "Registra tu peso");
        }

        JSONObject h = d.optJSONObject("habits");
        int total = h != null ? h.optInt("total", 0) : 0;
        // Si el día ha cambiado desde la última vez que se abrió la app, hoy va 0.
        boolean sameDay = WidgetData.today().equals(d.optString("date"));
        int done = h != null && sameDay ? h.optInt("done", 0) : 0;
        int streak = h != null ? h.optInt("streak", 0) : 0;
        if (total > 0) {
            v.setTextViewText(R.id.habits_value, String.valueOf(done));
            v.setTextViewText(R.id.habits_total, "/" + total);
            v.setViewVisibility(R.id.habits_total, View.VISIBLE);
            v.setViewVisibility(R.id.habits_bar, View.VISIBLE);
            v.setProgressBar(R.id.habits_bar, total, done, false);
            String sub = done >= total ? "¡Día completo!" : "Racha: " + streak + (streak == 1 ? " día" : " días");
            v.setTextViewText(R.id.habits_sub, sub);
        } else {
            v.setTextViewText(R.id.habits_value, "–");
            v.setViewVisibility(R.id.habits_total, View.GONE);
            v.setViewVisibility(R.id.habits_bar, View.GONE);
            v.setTextViewText(R.id.habits_sub, "Crea tu primer hábito");
        }

        v.setOnClickPendingIntent(R.id.stats_weight, WidgetData.link(c, "peso", 10));
        v.setOnClickPendingIntent(R.id.stats_habits, WidgetData.link(c, "habitos", 11));
        return v;
    }
}
