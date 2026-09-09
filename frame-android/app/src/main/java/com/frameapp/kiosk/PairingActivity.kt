package com.frameapp.kiosk

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.frameapp.kiosk.databinding.ActivityPairingBinding
import kotlinx.coroutines.launch

class PairingActivity : AppCompatActivity() {
    private lateinit var binding: ActivityPairingBinding
    private val handler = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            render()
            handler.postDelayed(this, 1_000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityPairingBinding.inflate(layoutInflater)
        setContentView(binding.root)

        LocalServerService.start(this)
        render()
        binding.btnBack.setOnClickListener { finish() }
        binding.btnRefreshCode.setOnClickListener {
            if (Prefs.cloudSyncEnabled()) {
                FriendCode.refresh()
            }
            PairingPin.refresh()
            render()
            pushCloudCodeIfNeeded()
        }
        pushCloudCodeIfNeeded()
    }

    override fun onResume() {
        super.onResume()
        handler.removeCallbacks(tick)
        handler.post(tick)
    }

    override fun onPause() {
        handler.removeCallbacks(tick)
        super.onPause()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            finish()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun render() {
        val pin = PairingPin.ensureValid()
        binding.friendCode.text = pin.toCharArray().joinToString("  ")
        val remainMin = (PairingPin.millisRemaining() / 60_000L).coerceAtLeast(0)
        val remainSec = ((PairingPin.millisRemaining() % 60_000L) / 1000L)
        binding.pairHint.text = getString(
            R.string.pairing_local_hint,
            remainMin,
            remainSec,
        )
        val ssid = WifiHelper.getConnectedSsid(this)?.takeIf { it.isNotBlank() && it != "<unknown ssid>" }
        val paired = CompanionStore.count()
        binding.deviceIdText.text = buildString {
            if (ssid != null) append("Wi‑Fi · $ssid")
            else append("Connect this frame to Wi‑Fi")
            if (paired > 0) {
                if (isNotEmpty()) append("\n")
                append(if (paired == 1) "1 phone linked" else "$paired phones linked")
            }
        }
    }

    private fun pushCloudCodeIfNeeded() {
        if (!Prefs.cloudSyncEnabled() || Prefs.apiBaseUrl().isBlank()) return
        lifecycleScope.launch {
            runCatching { SyncClient.registerFriendCode() }
        }
    }
}
