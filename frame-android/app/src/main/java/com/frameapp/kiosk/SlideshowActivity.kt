package com.frameapp.kiosk

import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.BitmapFactory
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.ImageView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.media3.common.MediaItem as ExoMediaItem
import androidx.media3.common.Player
import androidx.media3.common.VideoSize
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.AspectRatioFrameLayout
import com.frameapp.kiosk.databinding.ActivitySlideshowBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Wall canvas — plays media per slideshow settings. Tap for photo overlay. */
class SlideshowActivity : AppCompatActivity() {
    private lateinit var binding: ActivitySlideshowBinding
    private var player: ExoPlayer? = null
    private val handler = Handler(Looper.getMainLooper())
    private var index = 0
    private var items: List<MediaItem> = emptyList()
    private var overlayVisible = false
    private var displayAsleep = false

    private val advanceRunnable = Runnable { advance() }
    private val clockRunnable = object : Runnable {
        override fun run() {
            updateStatusBar(lastWeather)
            handler.postDelayed(this, 30_000)
        }
    }
    private val weatherRunnable = object : Runnable {
        override fun run() {
            refreshWeather()
            handler.postDelayed(this, 30 * 60_000L)
        }
    }
    private var lastWeather: WeatherSnapshot? = null
    private val sleepRunnable = object : Runnable {
        override fun run() {
            applySleepState()
            handler.postDelayed(this, 30_000)
        }
    }
    private val idleReSleepRunnable = Runnable {
        if (SleepSchedule.inSleepWindow()) {
            SleepSchedule.allowSleepAgain()
            enterSleep()
        }
    }
    private val emptyExitRunnable = Runnable {
        if (MediaStore.list().isEmpty() && !isFinishing) {
            startActivity(Intent(this, HomeHubActivity::class.java))
            finish()
        }
    }
    private val mediaListener = MediaEvents.Listener {
        runOnUiThread {
            val hadItems = items.isNotEmpty()
            refreshLibrary(restart = !hadItems)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySlideshowBinding.inflate(layoutInflater)
        setContentView(binding.root)
        FrameUi.enterImmersive(this, binding.root)
        FrameUi.applyBrightness(this, Prefs.brightness())

        binding.photoView.setOnClickListener { if (!displayAsleep) setOverlay(true) }
        binding.playerClip.setOnClickListener { if (!displayAsleep) setOverlay(true) }
        binding.emptyText.setOnClickListener {
            if (displayAsleep) {
                wakeDisplay()
                return@setOnClickListener
            }
            startActivity(
                Intent(this, SettingsHubActivity::class.java)
                    .putExtra(SettingsHubActivity.EXTRA_OPEN_DRAWER, true),
            )
        }
        binding.sleepTouchCatcher.setOnClickListener { wakeDisplay() }
        LocalServerService.start(this)

        // Top Pill Actions
        binding.btnOverlayAddCompanion.setOnClickListener {
            setOverlay(false)
            startActivity(Intent(this, PairingActivity::class.java))
        }
        binding.btnOverlayPhotos.setOnClickListener {
            setOverlay(false)
            startActivity(
                Intent(this, SettingsHubActivity::class.java)
                    .putExtra(SettingsHubActivity.EXTRA_SECTION, SettingsHubActivity.SECTION_MY_PHOTOS),
            )
        }
        binding.btnOverlaySettings.setOnClickListener {
            setOverlay(false)
            startActivity(
                Intent(this, SettingsHubActivity::class.java)
                    .putExtra(SettingsHubActivity.EXTRA_OPEN_DRAWER, true),
            )
        }
        binding.btnOverlayPower.setOnClickListener {
            promptPowerOff()
        }

        // Bottom Pill Actions
        binding.btnOverlayScale.setOnClickListener { toggleScale() }
        binding.btnOverlayPrev.setOnClickListener { showPrevious() }
        binding.btnOverlayNext.setOnClickListener { showNext() }
        binding.btnOverlayPin.setOnClickListener { togglePinFocus() }
        binding.btnOverlayDelete.setOnClickListener { deleteCurrent() }
        binding.btnOverlayClose.setOnClickListener { setOverlay(false) }

        binding.overlay.setOnClickListener { setOverlay(false) }
        binding.overlayContainer.setOnClickListener { /* consume so outside tap dismisses */ }

        player = ExoPlayer.Builder(this).build().also { p ->
            binding.playerView.player = p
            p.repeatMode = Player.REPEAT_MODE_OFF
            p.addListener(object : Player.Listener {
                override fun onPlaybackStateChanged(playbackState: Int) {
                    if (playbackState == Player.STATE_ENDED && DisplayQueue.shouldAutoAdvance(items.size)) {
                        advance()
                    }
                }

                override fun onVideoSizeChanged(videoSize: VideoSize) {
                    applyCurrentVideoEdit(videoSize.width, videoSize.height)
                }
            })
        }
    }

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (ev.action == MotionEvent.ACTION_DOWN && !displayAsleep && SleepSchedule.inSleepWindow()) {
            // Any interaction during a temporary wake resets the idle re-sleep timer.
            scheduleIdleReSleep()
        }
        return super.dispatchTouchEvent(ev)
    }

    override fun onResume() {
        super.onResume()
        FrameUi.enterImmersive(this, binding.root)
        applyScale()
        MediaEvents.addListener(mediaListener)
        FrameSync.start(this) {
            runOnUiThread {
                refreshLibrary(restart = false)
            }
        }
        handler.removeCallbacks(sleepRunnable)
        handler.post(sleepRunnable)
        handler.removeCallbacks(clockRunnable)
        handler.post(clockRunnable)
        handler.removeCallbacks(weatherRunnable)
        handler.post(weatherRunnable)
        refreshLibrary(restart = items.isEmpty())
        applySleepState()
        lifecycleScope.launch {
            runCatching { OtaChecker.checkAndMaybePrompt(this@SlideshowActivity) }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        FrameUi.onOrientationChanged(this, binding.root)
        applyScale()
        if (!displayAsleep && items.isNotEmpty() && !overlayVisible) {
            val item = items.getOrNull(index % items.size)
            if (item != null && item.isVideo) {
                binding.playerClip.post {
                    applyCurrentVideoEdit(player?.videoSize?.width ?: 0, player?.videoSize?.height ?: 0)
                }
            } else if (item != null && !item.isVideo && binding.photoView.visibility == View.VISIBLE) {
                val bmp = BitmapFactory.decodeFile(item.file.absolutePath)
                binding.photoView.setImageBitmap(bmp)
            }
        }
        updateStatusBar()
    }

    private fun refreshWeather() {
        lifecycleScope.launch {
            val snap = if (Prefs.showWeather()) WeatherClient.current() else null
            lastWeather = snap
            runOnUiThread { updateStatusBar(snap) }
        }
    }

    override fun onPause() {
        MediaEvents.removeListener(mediaListener)
        handler.removeCallbacks(emptyExitRunnable)
        FrameSync.stop(this)
        super.onPause()
        handler.removeCallbacks(advanceRunnable)
        handler.removeCallbacks(sleepRunnable)
        handler.removeCallbacks(clockRunnable)
        handler.removeCallbacks(weatherRunnable)
        handler.removeCallbacks(idleReSleepRunnable)
        player?.pause()
    }

    override fun onDestroy() {
        super.onDestroy()
        handler.removeCallbacks(advanceRunnable)
        handler.removeCallbacks(sleepRunnable)
        handler.removeCallbacks(clockRunnable)
        handler.removeCallbacks(weatherRunnable)
        handler.removeCallbacks(idleReSleepRunnable)
        player?.release()
        player = null
    }

    private fun setOverlay(visible: Boolean) {
        overlayVisible = visible
        binding.overlay.visibility = if (visible) View.VISIBLE else View.GONE
        updateStatusBar()
        if (visible) {
            handler.removeCallbacks(advanceRunnable)
            player?.pause()
            updateOverlayMetadata()
        } else if (DisplayQueue.shouldAutoAdvance(items.size) && items.isNotEmpty() && !displayAsleep) {
            showCurrent()
        }
    }

    private fun updateOverlayMetadata() {
        // Wi-Fi Status
        try {
            val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            val ssid = wm?.connectionInfo?.ssid?.trim('"', ' ')
            binding.overlayWifiStatus.text = if (!ssid.isNullOrEmpty() && ssid != "<unknown ssid>") ssid else "Wi‑Fi"
        } catch (_: Exception) {
            binding.overlayWifiStatus.text = "Wi‑Fi"
        }

        val focused = Prefs.displayMode() == DisplayMode.FOCUS
        // Media Info & Date
        if (items.isNotEmpty()) {
            val cur = (index % items.size) + 1
            binding.overlayMediaInfo.text = if (focused) {
                "Focus · 1 photo"
            } else {
                "Slideshow · $cur of ${items.size}"
            }
            val item = items[index % items.size]
            val df = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())
            binding.overlayDateText.text = df.format(Date(item.file.lastModified()))
        } else {
            binding.overlayMediaInfo.text = if (focused) "Focus" else "Slideshow"
            binding.overlayDateText.text = ""
        }

        binding.tvPinLabel.text = if (focused) "Unpin" else "Pin"
        binding.btnOverlayPrev.visibility = if (focused) View.GONE else View.VISIBLE
        binding.btnOverlayNext.visibility = if (focused) View.GONE else View.VISIBLE

        // Scale label
        val isFill = Prefs.imageScale() == "fill"
        binding.tvScaleLabel.text = if (isFill) "Fit screen" else "Fill screen"
    }

    private fun togglePinFocus() {
        if (items.isEmpty()) return
        if (Prefs.displayMode() == DisplayMode.FOCUS) {
            Prefs.unpinToSlideshow()
        } else {
            Prefs.pinMedia(items[index % items.size].id)
        }
        refreshLibrary(restart = true)
        updateOverlayMetadata()
    }

    private fun toggleScale() {
        val current = Prefs.imageScale()
        val next = if (current == "fill") "fit" else "fill"
        Prefs.setImageScale(next)
        applyScale()
        updateOverlayMetadata()
        if (items.isNotEmpty()) {
            val item = items[index % items.size]
            if (item.isVideo) {
                applyCurrentVideoEdit(player?.videoSize?.width ?: 0, player?.videoSize?.height ?: 0)
            }
        }
    }

    private fun showPrevious() {
        if (items.isEmpty()) return
        index = if (index - 1 < 0) items.size - 1 else index - 1
        showCurrent(allowWhileOverlay = true)
        updateOverlayMetadata()
    }

    private fun showNext() {
        if (items.isEmpty()) return
        index = (index + 1) % items.size
        showCurrent(allowWhileOverlay = true)
        updateOverlayMetadata()
    }

    private fun promptPowerOff() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.power_off_title)
            .setMessage(R.string.power_off_body)
            .setPositiveButton(R.string.power_off_confirm) { _, _ ->
                setOverlay(false)
                enterSleep()
            }
            .setNegativeButton(R.string.power_off_cancel, null)
            .show()
    }

    private fun applyScale() {
        val fit = Prefs.imageScale() == "fit"
        binding.photoView.scaleType =
            if (fit) ImageView.ScaleType.FIT_CENTER else ImageView.ScaleType.CENTER_CROP

        binding.playerView.resizeMode =
            if (fit) AspectRatioFrameLayout.RESIZE_MODE_FIT else AspectRatioFrameLayout.RESIZE_MODE_ZOOM
        applyDisplayFilter()
    }

    private fun applyDisplayFilter() {
        val filter = DisplayFilter.fromId(Prefs.displayFilter())
        DisplayFilterApplier.apply(binding.photoView, filter)
        DisplayFilterApplier.applyLayer(binding.playerView, filter)
    }

    private fun updateCaptionOverlay(item: MediaItem?) {
        if (!Prefs.showCaption() || item == null || overlayVisible || displayAsleep) {
            binding.captionOverlay.visibility = View.GONE
            return
        }
        val from = item.meta?.from?.takeIf { it.isNotBlank() }
        val caption = item.meta?.caption?.takeIf { it.isNotBlank() }
        val df = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())
        val date = df.format(Date(item.createdAt))
        val line = buildString {
            when {
                from != null && caption != null -> append("$from · $caption · $date")
                from != null -> append("$from · $date")
                caption != null -> append("$caption · $date")
                else -> append(date)
            }
        }
        val sizeSp = when (Prefs.displayTextSize()) {
            "Small" -> 14f
            "Large" -> 22f
            else -> 18f
        }
        binding.captionOverlay.textSize = sizeSp
        binding.captionOverlay.text = line
        binding.captionOverlay.visibility = View.VISIBLE
    }

    private fun deleteCurrent() {
        if (items.isEmpty()) return
        val id = items[index % items.size].id
        MediaStore.delete(id)
        setOverlay(false)
        refreshLibrary(restart = true)
        if (items.isEmpty()) {
            startActivity(Intent(this, HomeHubActivity::class.java))
            finish()
        }
    }

    private fun refreshLibrary(restart: Boolean) {
        val previousCount = items.size
        val previousId = items.getOrNull(index % items.size.coerceAtLeast(1))?.id
        items = DisplayQueue.resolve()
        if (displayAsleep) return
        if (items.isEmpty()) {
            binding.emptyText.visibility = View.VISIBLE
            binding.photoView.visibility = View.GONE
            binding.playerClip.visibility = View.GONE
            player?.stop()
            handler.removeCallbacks(advanceRunnable)
            // Debounce — upsert used to delete-before-write and briefly look empty.
            handler.removeCallbacks(emptyExitRunnable)
            handler.postDelayed(emptyExitRunnable, 1_500L)
            return
        }
        handler.removeCallbacks(emptyExitRunnable)
        binding.emptyText.visibility = View.GONE
        if (previousId != null) {
            val found = items.indexOfFirst { it.id == previousId }
            if (found >= 0) index = found
        }
        if (restart || index >= items.size || previousCount == 0) {
            if (index >= items.size) index = 0
            showCurrent()
        }
        if (overlayVisible) updateOverlayMetadata()
    }

    private fun showCurrent(allowWhileOverlay: Boolean = false) {
        handler.removeCallbacks(advanceRunnable)
        if (SleepSchedule.shouldSleepNow() || items.isEmpty() || displayAsleep) {
            if (SleepSchedule.shouldSleepNow() || displayAsleep) {
                binding.photoView.visibility = View.GONE
                binding.playerClip.visibility = View.GONE
                player?.stop()
            }
            return
        }
        if (overlayVisible && !allowWhileOverlay) {
            return
        }
        val item = items[index % items.size]
        if (item.isVideo) {
            binding.photoView.visibility = View.GONE
            binding.playerClip.visibility = View.VISIBLE
            applyScale()
            binding.playerClip.post {
                applyCurrentVideoEdit(player?.videoSize?.width ?: 0, player?.videoSize?.height ?: 0)
            }
            player?.setMediaItem(ExoMediaItem.fromUri(Uri.fromFile(item.file)))
            player?.prepare()
            applyDisplayFilter()
            updateCaptionOverlay(item)
            if (DisplayQueue.shouldAutoAdvance(items.size) && !overlayVisible) {
                player?.play()
            } else {
                player?.pause()
            }
        } else {
            player?.stop()
            binding.playerClip.visibility = View.GONE
            binding.photoView.visibility = View.VISIBLE
            applyScale()
            val bmp = BitmapFactory.decodeFile(item.file.absolutePath)
            if (bmp == null) {
                // Corrupt / incomplete file — skip instead of flashing blank
                if (DisplayQueue.shouldAutoAdvance(items.size)) {
                    handler.postDelayed(advanceRunnable, 300L)
                } else {
                    binding.emptyText.visibility = View.VISIBLE
                    binding.photoView.visibility = View.GONE
                }
                return
            }
            binding.photoView.setImageBitmap(bmp)
            applyDisplayFilter()
            updateCaptionOverlay(item)
            if (DisplayQueue.shouldAutoAdvance(items.size) && !overlayVisible) {
                handler.postDelayed(advanceRunnable, Prefs.intervalSeconds().coerceAtLeast(5) * 1000L)
            }
        }
    }

    private fun applyCurrentVideoEdit(videoW: Int, videoH: Int) {
        if (items.isEmpty()) return
        val item = items[index % items.size]
        MediaCrop.apply(binding.playerClip, binding.playerView, videoW, videoH, item.edit, Prefs.imageScale())
    }

    private fun advance() {
        if (!DisplayQueue.shouldAutoAdvance(items.size) || overlayVisible || displayAsleep) return
        index = (index + 1) % items.size
        showCurrent()
    }

    private fun updateStatusBar(weather: WeatherSnapshot? = lastWeather) {
        if (overlayVisible || displayAsleep) {
            binding.statusBar.visibility = View.GONE
            binding.captionOverlay.visibility = View.GONE
            return
        }
        val showClock = Prefs.showClock()
        val showWeather = Prefs.showWeather() && weather != null
        if (!showClock && !showWeather) {
            binding.statusBar.visibility = View.GONE
        } else {
            binding.statusBar.visibility = View.VISIBLE
            if (showClock) {
                binding.clockText.visibility = View.VISIBLE
                val pattern = if (android.text.format.DateFormat.is24HourFormat(this)) "HH:mm" else "h:mm"
                binding.clockText.text = SimpleDateFormat(pattern, Locale.getDefault()).format(Date())
            } else {
                binding.clockText.visibility = View.GONE
            }
            if (showWeather && weather != null) {
                binding.weatherText.visibility = View.VISIBLE
                binding.weatherText.text = weather.compact()
            } else {
                binding.weatherText.visibility = View.GONE
            }
        }
        if (items.isNotEmpty()) {
            updateCaptionOverlay(items[index % items.size])
        } else {
            binding.captionOverlay.visibility = View.GONE
        }
    }

    private fun applySleepState() {
        if (SleepSchedule.shouldSleepNow()) {
            enterSleep()
        } else if (displayAsleep) {
            // Sleep window ended — fully awake until the next night.
            wakeDisplay(fromSchedule = true)
        }
    }

    private fun enterSleep() {
        handler.removeCallbacks(idleReSleepRunnable)
        if (displayAsleep) {
            // Re-assert low-power display state (e.g. after resume).
            applyDisplayOff()
            return
        }
        displayAsleep = true
        setOverlay(false)
        handler.removeCallbacks(advanceRunnable)
        player?.stop()
        binding.photoView.visibility = View.GONE
            binding.playerClip.visibility = View.GONE
        binding.emptyText.visibility = View.GONE
        binding.statusBar.visibility = View.GONE
        binding.captionOverlay.visibility = View.GONE
        binding.sleepTouchCatcher.visibility = View.VISIBLE
        applyDisplayOff()
    }

    private fun applyDisplayOff() {
        // Phone-like: drop keep-on so the panel can power down; dim to 0;
        // stop media so CPU/GPU aren't driving a slideshow into a dark panel.
        binding.root.keepScreenOn = false
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        FrameUi.applyBrightness(this, 0)
    }

    private fun wakeDisplay(fromSchedule: Boolean = false) {
        handler.removeCallbacks(idleReSleepRunnable)
        if (!fromSchedule) {
            SleepSchedule.wakeFromUser()
        }
        displayAsleep = false
        binding.sleepTouchCatcher.visibility = View.GONE
        binding.root.keepScreenOn = true
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        FrameUi.applyBrightness(this, Prefs.brightness())
        FrameUi.enterImmersive(this, binding.root)
        binding.emptyText.text = getString(R.string.empty_library)
        refreshLibrary(restart = false)
        if (items.isEmpty()) {
            binding.emptyText.visibility = View.VISIBLE
        } else {
            showCurrent()
        }
        updateStatusBar()
        // During overnight hours, go back to sleep after idle; after wake hour, stay on.
        if (!fromSchedule && SleepSchedule.inSleepWindow()) {
            scheduleIdleReSleep()
        }
    }

    private fun scheduleIdleReSleep() {
        handler.removeCallbacks(idleReSleepRunnable)
        if (!SleepSchedule.inSleepWindow()) return
        handler.postDelayed(idleReSleepRunnable, Prefs.sleepIdleSeconds() * 1000L)
    }
}
