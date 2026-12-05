package com.nachobaru.grizz;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Widget "Grizz · Hoy": último peso y hábitos hechos hoy.
 * Se adapta a la altura: completo (con barra), compacto (una fila) y mini (sin textos de abajo),
 * para que nunca se corte por abajo.
 */
public class StatsWidget extends AppWidgetProvider {

    private static final int FULL = 0, COMPACT = 1, MINI = 2;
    // Alturas (dp) a partir de las que cabe cada versión.
    private static final float FULL_MIN_H = 112f, COMPACT_MIN_H = 76f;

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) update(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opts) {
        update(c, m, id);
    }

    static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, StatsWidget.class));
        for (int id : ids) update(c, m, id);
    }

    private static void update(Context c, AppWidgetManager m, int id) {
        JSONObject d = WidgetData.read(c);
        RemoteViews views;
        if (Build.VERSION.SDK_INT >= 31) {
            // Android 12+: el launcher elige la versión que cabe en el tamaño real.
            Map<SizeF, RemoteViews> map = new HashMap<>();
            map.put(new SizeF(100f, 0f), build(c, d, MINI));
            map.put(new SizeF(100f, COMPACT_MIN_H), build(c, d, COMPACT));
            map.put(new SizeF(100f, FULL_MIN_H), build(c, d, FULL));
            views = new RemoteViews(map);
        } else {
            // Android < 12: altura en vertical = MAX_HEIGHT, en horizontal = MIN_HEIGHT.
            Bundle o = m.getAppWidgetOptions(id);
            int portraitH = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            int landscapeH = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
            if (portraitH == 0) {
                views = build(c, d, FULL);
            } else {
                views = new RemoteViews(build(c, d, variantFor(landscapeH)), build(c, d, variantFor(portraitH)));
            }
        }
        m.updateAppWidget(id, views);
    }

    private static int variantFor(float heightDp) {
        if (heightDp >= FULL_MIN_H) return FULL;
        if (heightDp >= COMPACT_MIN_H) return COMPACT;
        return MINI;
    }

    static RemoteViews build(Context c, JSONObject d, int variant) {
        int layout = variant == FULL ? R.layout.widget_stats : R.layout.widget_stats_compact;
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        boolean hasBar = variant == FULL;
        int subVis = variant == MINI ? View.GONE : View.VISIBLE;
        v.setViewVisibility(R.id.weight_sub, subVis);
        v.setViewVisibility(R.id.habits_sub, subVis);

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
            if (hasBar) {
                v.setViewVisibility(R.id.habits_bar, View.VISIBLE);
                v.setProgressBar(R.id.habits_bar, total, done, false);
            }
            String sub = done >= total ? "¡Día completo!" : "Racha: " + streak + (streak == 1 ? " día" : " días");
            v.setTextViewText(R.id.habits_sub, sub);
        } else {
            v.setTextViewText(R.id.habits_value, "–");
            v.setViewVisibility(R.id.habits_total, View.GONE);
            if (hasBar) v.setViewVisibility(R.id.habits_bar, View.GONE);
            v.setTextViewText(R.id.habits_sub, "Crea tu primer hábito");
        }

        v.setOnClickPendingIntent(R.id.stats_weight, WidgetData.link(c, "peso", 10));
        v.setOnClickPendingIntent(R.id.stats_habits, WidgetData.link(c, "habitos", 11));
        return v;
    }
}
