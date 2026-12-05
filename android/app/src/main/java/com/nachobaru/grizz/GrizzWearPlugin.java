package com.nachobaru.grizz;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.PutDataRequest;
import com.google.android.gms.wearable.Wearable;
import org.json.JSONArray;
import java.lang.ref.WeakReference;

/**
 * Puente con el reloj Wear OS.
 *  - sync({json}): publica presets TABATA y rutinas en /grizz/sync. La Data Layer lo guarda
 *    y lo entrega al reloj en cuanto se conecta (solo viaja si ha cambiado).
 *  - takePending(): devuelve {items:[json…]} con los entrenos llegados del reloj y vacía la cola.
 *  - evento "wearSession": avisa de que hay entrenos nuevos mientras la app está abierta.
 */
@CapacitorPlugin(name = "GrizzWear")
public class GrizzWearPlugin extends Plugin {
    private static WeakReference<GrizzWearPlugin> current = new WeakReference<>(null);

    @Override
    public void load() {
        current = new WeakReference<>(this);
    }

    static void notifyPending() {
        GrizzWearPlugin p = current.get();
        if (p != null) p.notifyListeners("wearSession", new JSObject());
    }

    @PluginMethod
    public void sync(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("json requerido"); return; }
        PutDataMapRequest req = PutDataMapRequest.create("/grizz/sync");
        req.getDataMap().putString("json", json);
        PutDataRequest put = req.asPutDataRequest().setUrgent();
        Wearable.getDataClient(getContext()).putDataItem(put)
            .addOnSuccessListener(i -> call.resolve())
            .addOnFailureListener(e -> call.reject(e.getMessage() != null ? e.getMessage() : "sin reloj"));
    }

    @PluginMethod
    public void takePending(PluginCall call) {
        JSONArray a = WearSyncService.take(getContext());
        JSArray items = new JSArray();
        for (int i = 0; i < a.length(); i++) items.put(a.optString(i));
        JSObject r = new JSObject();
        r.put("items", items);
        call.resolve(r);
    }
}
