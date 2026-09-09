package com.frameapp.kiosk

import android.content.Intent
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity

/** Legacy section activity — forwards into the drawer Settings hub. */
class SettingsSectionActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val section = intent.getStringExtra(EXTRA_SECTION) ?: SettingsHubActivity.SECTION_THIS_FRAME
        startActivity(
            Intent(this, SettingsHubActivity::class.java)
                .putExtra(SettingsHubActivity.EXTRA_SECTION, section)
                .putExtra(SettingsHubActivity.EXTRA_OPEN_DRAWER, true),
        )
        finish()
    }

    companion object {
        const val EXTRA_SECTION = "section"
        const val SECTION_THIS_FRAME = SettingsHubActivity.SECTION_THIS_FRAME
        const val SECTION_SPACE = SettingsHubActivity.SECTION_SPACE
        const val SECTION_COMPANIONS = SettingsHubActivity.SECTION_COMPANIONS
        const val SECTION_DISPLAY = SettingsHubActivity.SECTION_DISPLAY
        const val SECTION_SLIDESHOW = SettingsHubActivity.SECTION_SLIDESHOW
        const val SECTION_NOTIFICATIONS = SettingsHubActivity.SECTION_NOTIFICATIONS
        const val SECTION_BACKUP = SettingsHubActivity.SECTION_BACKUP
        const val SECTION_HELP = SettingsHubActivity.SECTION_HELP
        const val SECTION_ABOUT = SettingsHubActivity.SECTION_ABOUT
    }
}
