package com.frameapp.kiosk

import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import com.frameapp.kiosk.databinding.ActivityHomeHubBinding

/** Empty-frame home: Add companion + Settings only. With media, Main routes to slideshow. */
class HomeHubActivity : AppCompatActivity() {
    private lateinit var binding: ActivityHomeHubBinding

    private val mediaListener = MediaEvents.Listener {
        runOnUiThread { goSlideshowIfReady() }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityHomeHubBinding.inflate(layoutInflater)
        setContentView(binding.root)
        FrameUi.enterImmersive(this, binding.root)
        FrameUi.applyBrightness(this, Prefs.brightness())

        binding.btnAddCompanion.setOnClickListener {
            startActivity(Intent(this, PairingActivity::class.java))
        }
        binding.btnSettings.setOnClickListener {
            startActivity(
                Intent(this, SettingsHubActivity::class.java).putExtra(
                    SettingsHubActivity.EXTRA_OPEN_DRAWER,
                    true,
                ),
            )
        }
    }

    override fun onResume() {
        super.onResume()
        FrameUi.enterImmersive(this, binding.root)
        MediaEvents.addListener(mediaListener)
        if (goSlideshowIfReady()) return
        refreshLabels()
        FrameSync.start(this) {
            runOnUiThread {
                if (!goSlideshowIfReady()) refreshLabels()
            }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        FrameUi.onOrientationChanged(this, binding.root)
    }

    override fun onPause() {
        MediaEvents.removeListener(mediaListener)
        FrameSync.stop(this)
        super.onPause()
    }

    /** Frame MediaStore is source of truth — open wall as soon as files land. */
    private fun goSlideshowIfReady(): Boolean {
        val count = MediaStore.list().size
        refreshLabels(count)
        if (count == 0) return false
        startActivity(Intent(this, SlideshowActivity::class.java))
        finish()
        return true
    }

    private fun refreshLabels(itemCount: Int = MediaStore.list().size) {
        val name = Prefs.frameName()
        val location = Prefs.frameLocation()
        binding.frameLabel.text = name
        binding.metaLine.text = buildString {
            append(location.uppercase())
            append(" · $itemCount ITEM${if (itemCount == 1) "" else "S"}")
            val n = CompanionStore.count()
            if (n > 0) append(" · $n PAIRED")
        }
    }
}
