package com.frameapp.kiosk

import android.content.Intent
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity

/** LAUNCHER entry — onboarding, empty home, or wall slideshow when media exists. */
class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        route()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        route()
    }

    private fun route() {
        if (intent.getBooleanExtra("reset_data", false)) {
            Prefs.factoryReset()
            Prefs.setOnboardingDone(false)
        }
        val target = when {
            !Prefs.onboardingDone() -> Intent(this, OnboardingActivity::class.java)
            MediaStore.list().isNotEmpty() -> Intent(this, SlideshowActivity::class.java)
            else -> Intent(this, HomeHubActivity::class.java)
        }
        target.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        startActivity(target)
        finish()
    }
}
