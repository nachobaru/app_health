package com.nachobaru.grizz;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget "Grizz · TABATA": hasta 4 rutinas guardadas; al tocar una, arranca el temporizador. */
public class TabataWidget extends AppWidgetProvider {

    private static final int[] SLOTS = { R.id.preset_0, R.id.preset_1, R.id.preset_2, R.id.preset_3 };
    private static final int[] NAMES = { R.id.preset_0_name, R.id.preset_1_name, R.id.preset_2_name, R.id.preset_3_name };
    private static final int[] INFOS = { R.id.preset_0_info, R.id.preset_1_info, R.id.preset_2_info, R.id.preset_3_info };

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, TabataWidget.class));
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static RemoteViews build(Context c) {
        JSONObject d = WidgetData.read(c);
        JSONArray presets = d.optJSONArray("presets");
        int n = presets != null ? Math.min(presets.length(), SLOTS.length) : 0;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_tabata);

        for (int i = 0; i < SLOTS.length; i++) {
            JSONObject p = i < n ? presets.optJSONObject(i) : null;
            if (p == null) {
                v.setViewVisibility(SLOTS[i], (i ^ 1) < n ? View.INVISIBLE : View.GONE);
                continue;
            }
            v.setViewVisibility(SLOTS[i], View.VISIBLE);
            v.setTextViewText(NAMES[i], p.optString("name", "Rutina"));
            v.setTextViewText(INFOS[i], p.optString("info", ""));
            v.setOnClickPendingIntent(SLOTS[i], WidgetData.link(c, "tabata/" + Uri.encode(p.optString("id")), 20 + i));
        }
        v.setViewVisibility(R.id.preset_row_1, n > 2 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.preset_row_0, n > 0 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.tabata_empty, n == 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.tabata_header, WidgetData.link(c, "training", 29));
        v.setOnClickPendingIntent(R.id.tabata_empty, WidgetData.link(c, "training", 28));
        return v;
    }
}
