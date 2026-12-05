package com.nachobaru.grizz;

import android.content.Context;
import android.content.SharedPreferences;
import com.google.android.gms.wearable.DataEvent;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.Wearable;
import com.google.android.gms.wearable.WearableListenerService;
import org.json.JSONArray;

/**
 * Recibe los entrenos terminados en el reloj (/grizz/done/<id>), los deja en una cola
 * y borra el elemento de la Data Layer. La app web los recoge con GrizzWear.takePending()
 * al abrirse o al instante si está abierta (evento "wearSession").
 */
public class WearSyncService extends WearableListenerService {
    static final String PREFS = "grizz_wear";
    static final String KEY = "pending";

    @Override
    public void onDataChanged(DataEventBuffer events) {
        try {
            for (DataEvent e : events) {
                if (e.getType() != DataEvent.TYPE_CHANGED) continue;
                DataItem item = e.getDataItem();
                String path = item.getUri().getPath();
                if (path == null || !path.startsWith("/grizz/done/")) continue;
                String json = DataMapItem.fromDataItem(item).getDataMap().getString("json");
                if (json != null) enqueue(this, json);
                Wearable.getDataClient(this).deleteDataItems(item.getUri());
            }
        } finally {
            events.release();
        }
        GrizzWearPlugin.notifyPending();
    }

    static synchronized void enqueue(Context ctx, String json) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, MODE_PRIVATE);
        try {
            JSONArray a = new JSONArray(p.getString(KEY, "[]"));
            a.put(json);
            p.edit().putString(KEY, a.toString()).apply();
        } catch (Exception ignored) {}
    }

    static synchronized JSONArray take(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, MODE_PRIVATE);
        JSONArray a;
        try { a = new JSONArray(p.getString(KEY, "[]")); } catch (Exception ex) { a = new JSONArray(); }
        p.edit().remove(KEY).apply();
        return a;
    }
}
