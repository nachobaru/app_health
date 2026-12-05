package com.nachobaru.grizz.wear

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Grizz.init(applicationContext)
        setContent { GrizzApp() }
    }

    override fun onStart() { super.onStart(); Grizz.sync.start() }
    override fun onStop() { Grizz.sync.stop(); super.onStop() }
}
