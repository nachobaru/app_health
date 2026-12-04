package com.nachobaru.grizz;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio de la app: pasa los datos a los widgets de la pantalla de inicio.
        registerPlugin(GrizzWidgetsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
