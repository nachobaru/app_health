package com.nachobaru.grizz.wear

import android.content.Context
import android.net.Uri
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable

/**
 * Comunicación con el móvil por la Wearable Data Layer.
 *  - /grizz/sync           → lo escribe el móvil: presets TABATA y rutinas (JSON).
 *  - /grizz/done/<id>      → lo escribe el reloj: un entreno terminado (JSON). El móvil lo
 *                            guarda en Grizz y borra el elemento. Si el móvil no está cerca,
 *                            la Data Layer lo entrega al reconectar.
 */
class Sync(ctx: Context, private val onData: (String) -> Unit) : DataClient.OnDataChangedListener {
    private val client = Wearable.getDataClient(ctx)

    fun start() {
        client.addListener(this)
        client.getDataItems(Uri.parse("wear://*/grizz/sync")).addOnSuccessListener { buf ->
            try {
                for (item in buf) DataMapItem.fromDataItem(item).dataMap.getString("json")?.let(onData)
            } finally { buf.release() }
        }
    }

    fun stop() = client.removeListener(this)

    override fun onDataChanged(events: DataEventBuffer) {
        try {
            for (e in events) {
                if (e.type == DataEvent.TYPE_CHANGED && e.dataItem.uri.path == "/grizz/sync")
                    DataMapItem.fromDataItem(e.dataItem).dataMap.getString("json")?.let(onData)
            }
        } finally { events.release() }
    }

    fun sendSession(id: String, json: String, done: (Boolean) -> Unit) {
        val req = PutDataMapRequest.create("/grizz/done/$id").apply {
            dataMap.putString("json", json)
            dataMap.putLong("t", System.currentTimeMillis())
        }.asPutDataRequest().setUrgent()
        client.putDataItem(req).addOnSuccessListener { done(true) }.addOnFailureListener { done(false) }
    }
}
