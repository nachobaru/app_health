package com.nachobaru.grizz;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * La app web llama a GrizzWidgets.update({...}) cada vez que cambian los datos.
 * Se guardan en SharedPreferences y se redibujan los widgets.
 */
@CapacitorPlugin(name = "GrizzWidgets")
public class GrizzWidgetsPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        WidgetData.save(getContext(), call.getData().toString());
        StatsWidget.refreshAll(getContext());
        TabataWidget.refreshAll(getContext());
        call.resolve();
    }
}
