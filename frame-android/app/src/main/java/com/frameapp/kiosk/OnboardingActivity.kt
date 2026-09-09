package com.frameapp.kiosk

import android.app.Dialog
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.text.method.HideReturnsTransformationMethod
import android.text.method.PasswordTransformationMethod
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import androidx.lifecycle.lifecycleScope
import com.frameapp.kiosk.databinding.ActivityOnboardingBinding
import com.frameapp.kiosk.databinding.DialogWifiConnectBinding
import com.frameapp.kiosk.databinding.ItemWifiNetworkBinding
import com.google.android.material.button.MaterialButton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class OnboardingActivity : AppCompatActivity() {
    private lateinit var binding: ActivityOnboardingBinding
    private var step = 0
    private var selectedLanguage = Prefs.language()
    private var selectedLocation = Prefs.frameLocation()
    private var selectedTimezoneId = Prefs.timezoneId()
    private var is24Hour = Prefs.is24HourFormat()
    private var nameField: EditText? = null
    private var wifiScanReceiver: BroadcastReceiver? = null

    private enum class Step {
        Welcome,
        Language,
        Wifi,
        DateTime,
        Update,
        Restore,
        Name,
        Location,
        PairSplash,
    }

    private val steps = Step.values()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityOnboardingBinding.inflate(layoutInflater)
        setContentView(binding.root)
        FrameUi.enterImmersive(this, binding.root)

        binding.btnPrimary.setOnClickListener { onPrimary() }
        binding.btnSecondary.setOnClickListener { onSecondary() }
        render()
    }

    override fun onResume() {
        super.onResume()
        FrameUi.enterImmersive(this, binding.root)
    }

    override fun onDestroy() {
        super.onDestroy()
        unregisterWifiScan()
    }

    private fun unregisterWifiScan() {
        wifiScanReceiver?.let {
            runCatching { unregisterReceiver(it) }
            wifiScanReceiver = null
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        FrameUi.onOrientationChanged(this, binding.root)
    }

    /** Dismiss soft keyboard when user taps anywhere on screen outside the active EditText */
    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (ev.action == MotionEvent.ACTION_DOWN) {
            val v = currentFocus
            if (v is EditText) {
                val outRect = Rect()
                v.getGlobalVisibleRect(outRect)
                if (!outRect.contains(ev.rawX.toInt(), ev.rawY.toInt())) {
                    v.clearFocus()
                    val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
                    imm?.hideSoftInputFromWindow(v.windowToken, 0)
                }
            }
        }
        return super.dispatchTouchEvent(ev)
    }

    private fun onPrimary() {
        when (steps[step]) {
            Step.Language -> {
                Prefs.setLanguage(selectedLanguage)
                advance()
            }
            Step.Wifi -> {
                unregisterWifiScan()
                advance()
            }
            Step.DateTime -> {
                Prefs.setTimezoneId(selectedTimezoneId)
                Prefs.set24HourFormat(is24Hour)
                advance()
            }
            Step.Update -> {
                lifecycleScope.launch {
                    runCatching { OtaChecker.checkAndMaybePrompt(this@OnboardingActivity) }
                    advance()
                }
            }
            Step.Restore -> advance()
            Step.Name -> {
                val name = nameField?.text?.toString().orEmpty()
                Prefs.setFrameName(name)
                advance()
            }
            Step.Location -> {
                Prefs.setFrameLocation(selectedLocation)
                advance()
            }
            Step.PairSplash -> {
                Prefs.setOnboardingDone(true)
                startActivity(Intent(this, PairingActivity::class.java))
                startActivity(Intent(this, HomeHubActivity::class.java))
                finish()
            }
            else -> advance()
        }
    }

    private fun onSecondary() {
        when (steps[step]) {
            Step.Wifi -> {
                unregisterWifiScan()
                advance()
            }
            Step.Update -> advance()
            Step.Restore -> {
                Toast.makeText(this, R.string.backup_stub, Toast.LENGTH_LONG).show()
            }
            Step.PairSplash -> {
                Prefs.setOnboardingDone(true)
                startActivity(Intent(this, HomeHubActivity::class.java))
                finish()
            }
            else -> advance()
        }
    }

    private fun advance() {
        if (step >= steps.lastIndex) {
            Prefs.setOnboardingDone(true)
            startActivity(Intent(this, HomeHubActivity::class.java))
            finish()
            return
        }
        step += 1
        render()
    }

    private fun render() {
        unregisterWifiScan()
        val s = steps[step]
        binding.stepContent.removeAllViews()
        nameField = null
        binding.btnSecondary.visibility = View.GONE
        binding.btnPrimary.text = getString(R.string.continue_label)

        when (s) {
            Step.Welcome -> {
                binding.stepEyebrow.setText(R.string.welcome_eyebrow)
                binding.stepTitle.setText(R.string.welcome_title)
                binding.stepBody.setText(R.string.welcome_body)
            }
            Step.Language -> {
                binding.stepEyebrow.setText(R.string.language_title)
                binding.stepTitle.setText(R.string.language_title)
                binding.stepBody.setText(R.string.language_body)
                val languages = resources.getStringArray(R.array.frame_languages)
                chipFlow(languages, selectedLanguage) {
                    selectedLanguage = it
                    Prefs.setLanguage(it)
                    render()
                }
            }
            Step.Wifi -> {
                binding.stepEyebrow.setText(R.string.wifi_title)
                binding.stepTitle.setText(R.string.wifi_title)
                binding.stepBody.setText(R.string.wifi_body)
                binding.btnSecondary.visibility = View.VISIBLE
                binding.btnSecondary.setText(R.string.skip_label)
                renderWifiStep()
            }
            Step.DateTime -> {
                binding.stepEyebrow.setText(R.string.datetime_title)
                binding.stepTitle.setText(R.string.datetime_title)
                binding.stepBody.setText(R.string.datetime_body)
                renderDateTimeStep()
            }
            Step.Update -> {
                binding.stepEyebrow.setText(R.string.update_title)
                binding.stepTitle.setText(R.string.update_title)
                binding.stepBody.setText(R.string.update_body)
                binding.btnPrimary.setText(R.string.update_check)
                binding.btnSecondary.visibility = View.VISIBLE
                binding.btnSecondary.setText(R.string.skip_label)
            }
            Step.Restore -> {
                binding.stepEyebrow.setText(R.string.restore_title)
                binding.stepTitle.setText(R.string.restore_title)
                binding.stepBody.setText(R.string.restore_body)
                binding.btnPrimary.setText(R.string.restore_fresh)
                binding.btnSecondary.visibility = View.VISIBLE
                binding.btnSecondary.setText(R.string.restore_backup)
            }
            Step.Name -> {
                binding.stepEyebrow.setText(R.string.name_title)
                binding.stepTitle.setText(R.string.name_title)
                binding.stepBody.setText(R.string.name_body)
                val field = EditText(this).apply {
                    setText(Prefs.frameName())
                    setHint(R.string.name_hint)
                    setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.ink))
                    setHintTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.subtle))
                    typeface = ResourcesCompat.getFont(this@OnboardingActivity, R.font.ibm_plex_sans_medium)
                    setBackgroundResource(R.drawable.bg_card)
                    setPadding(32, 24, 32, 24)
                    textSize = 17f
                }
                nameField = field
                binding.stepContent.addView(
                    field,
                    LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT,
                    ),
                )
            }
            Step.Location -> {
                binding.stepEyebrow.setText(R.string.location_title)
                binding.stepTitle.setText(R.string.location_title)
                binding.stepBody.setText(R.string.location_body)
                val locations = resources.getStringArray(R.array.frame_locations)
                chipFlow(locations, selectedLocation) {
                    selectedLocation = it
                    Prefs.setFrameLocation(it)
                    render()
                }
            }
            Step.PairSplash -> {
                binding.stepEyebrow.setText(R.string.pair_splash_title)
                binding.stepTitle.setText(R.string.pair_splash_title)
                binding.stepBody.setText(R.string.pair_splash_body)
                binding.btnPrimary.setText(R.string.pair_splash_cta)
                binding.btnSecondary.visibility = View.VISIBLE
                binding.btnSecondary.setText(R.string.pair_splash_later)
            }
        }
    }

    // ==========================================
    // IN-APP WI-FI ONBOARDING (NO EXTERNAL EXIT)
    // ==========================================
    private fun renderWifiStep() {
        val container = binding.stepContent
        val fontMedium = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_medium)
        val fontSemibold = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_semibold)

        val connectedSsid = WifiHelper.getConnectedSsid(this)
        if (connectedSsid != null) {
            val connCard = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_card)
                setPadding(dp(20), dp(16), dp(20), dp(16))
            }
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                val icon = ImageView(this@OnboardingActivity).apply {
                    setImageResource(R.drawable.ic_wifi_signal_4)
                    imageTintList = ColorStateList.valueOf(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
                    layoutParams = LinearLayout.LayoutParams(dp(28), dp(28)).apply { marginEnd = dp(14) }
                }
                val info = LinearLayout(this@OnboardingActivity).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                    addView(TextView(this@OnboardingActivity).apply {
                        text = connectedSsid
                        textSize = 17f
                        typeface = fontSemibold
                        setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.ink))
                    })
                    addView(TextView(this@OnboardingActivity).apply {
                        text = "Connected • Ready to sync"
                        textSize = 14f
                        typeface = fontMedium
                        setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
                    })
                }
                addView(icon)
                addView(info)
            }
            connCard.addView(row)
            container.addView(connCard)
        }

        // Header for available networks + scan button
        val scanSpinner = ProgressBar(this).apply {
            isIndeterminate = true
            layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply { marginEnd = dp(8) }
        }
        val btnScan = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            text = "Scan"
            textSize = 13.5f
            typeface = fontMedium
            isAllCaps = false
            setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(16), 0, dp(8))
            val label = TextView(this@OnboardingActivity).apply {
                text = "NEARBY NETWORKS"
                textSize = 13f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.subtle))
                letterSpacing = 0.06f
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            addView(label)
            addView(scanSpinner)
            addView(btnScan)
        }
        container.addView(header)

        val netListContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        container.addView(netListContainer)

        val doScan = {
            scanSpinner.visibility = View.VISIBLE
            unregisterWifiScan()
            wifiScanReceiver = WifiHelper.scan(this) { results ->
                scanSpinner.visibility = View.GONE
                netListContainer.removeAllViews()
                if (results.isEmpty()) {
                    val empty = TextView(this).apply {
                        text = "No Wi-Fi networks found. Tap 'Scan' to refresh."
                        textSize = 14f
                        typeface = fontMedium
                        setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.muted))
                        setPadding(dp(16), dp(12), dp(16), dp(12))
                    }
                    netListContainer.addView(empty)
                } else {
                    val inflater = LayoutInflater.from(this)
                    results.forEach { net ->
                        val netBinding = ItemWifiNetworkBinding.inflate(inflater, netListContainer, false)
                        netBinding.wifiSsid.text = net.ssid
                        netBinding.wifiStatus.text = if (net.isConnected) "Connected" else "${net.securityType} • Signal: ${net.rssi} dBm"

                        val sigRes = when (net.level) {
                            4 -> R.drawable.ic_wifi_signal_4
                            3 -> R.drawable.ic_wifi_signal_3
                            2 -> R.drawable.ic_wifi_signal_2
                            1 -> R.drawable.ic_wifi_signal_1
                            else -> R.drawable.ic_wifi_signal_0
                        }
                        netBinding.wifiSignalIcon.setImageResource(sigRes)
                        netBinding.wifiLockIcon.visibility = if (net.isSecure) View.VISIBLE else View.GONE
                        netBinding.wifiConnectedBadge.visibility = if (net.isConnected) View.VISIBLE else View.GONE

                        netBinding.root.setOnClickListener {
                            showWifiConnectDialog(net)
                        }
                        netListContainer.addView(netBinding.root)
                    }
                }
            }
        }

        btnScan.setOnClickListener { doScan() }
        doScan()
    }

    private fun showWifiConnectDialog(net: WifiHelper.WifiNetwork) {
        val dialog = Dialog(this)
        val dialogBinding = DialogWifiConnectBinding.inflate(layoutInflater)
        dialog.setContentView(dialogBinding.root)
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        dialog.window?.setLayout((resources.displayMetrics.widthPixels * 0.55).toInt().coerceAtLeast(dp(440)), ViewGroup.LayoutParams.WRAP_CONTENT)

        dialogBinding.dialogSsid.text = net.ssid
        dialogBinding.dialogSecurity.text = "Security: ${net.securityType}"

        if (!net.isSecure) {
            dialogBinding.passwordLabel.visibility = View.GONE
            dialogBinding.dialogPassword.visibility = View.GONE
            dialogBinding.dialogShowPassword.visibility = View.GONE
        } else {
            dialogBinding.dialogShowPassword.setOnCheckedChangeListener { _, isChecked ->
                dialogBinding.dialogPassword.transformationMethod = if (isChecked) {
                    HideReturnsTransformationMethod.getInstance()
                } else {
                    PasswordTransformationMethod.getInstance()
                }
                dialogBinding.dialogPassword.setSelection(dialogBinding.dialogPassword.text.length)
            }
        }

        if (net.isConnected) {
            dialogBinding.btnForget.visibility = View.VISIBLE
            dialogBinding.btnForget.setOnClickListener {
                WifiHelper.forget(this, net.ssid)
                dialog.dismiss()
                binding.root.postDelayed({ render() }, 800)
            }
        }

        dialogBinding.btnCancel.setOnClickListener { dialog.dismiss() }
        dialogBinding.btnConnect.setOnClickListener {
            val pass = if (net.isSecure) dialogBinding.dialogPassword.text.toString().trim() else null
            if (net.isSecure && pass.isNullOrEmpty()) {
                dialogBinding.dialogError.text = "Please enter the Wi-Fi password"
                dialogBinding.dialogError.visibility = View.VISIBLE
                return@setOnClickListener
            }

            dialogBinding.dialogError.visibility = View.GONE
            dialogBinding.btnConnect.text = "Connecting..."
            dialogBinding.btnConnect.isEnabled = false

            lifecycleScope.launch {
                val success = withContext(Dispatchers.IO) {
                    WifiHelper.connect(this@OnboardingActivity, net.ssid, pass, net.securityType == "WEP")
                }
                if (success) {
                    Toast.makeText(this@OnboardingActivity, "Connected to ${net.ssid}", Toast.LENGTH_SHORT).show()
                    dialog.dismiss()
                    binding.root.postDelayed({ render() }, 1200)
                } else {
                    dialogBinding.dialogError.text = "Could not connect to ${net.ssid}. Please check the password."
                    dialogBinding.dialogError.visibility = View.VISIBLE
                    dialogBinding.btnConnect.text = "Connect"
                    dialogBinding.btnConnect.isEnabled = true
                }
            }
        }

        dialog.show()
    }

    // ==========================================
    // IN-APP DATE & TIME / TIMEZONE STEP
    // ==========================================
    private fun renderDateTimeStep() {
        val container = binding.stepContent
        val fontMedium = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_medium)
        val fontSemibold = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_semibold)

        // Time format toggle: 12-Hour vs 24-Hour
        val formatLabel = TextView(this).apply {
            text = "TIME DISPLAY FORMAT"
            textSize = 13f
            typeface = fontSemibold
            setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.subtle))
            letterSpacing = 0.06f
            setPadding(0, dp(4), 0, dp(8))
        }
        container.addView(formatLabel)

        val timeFormats = arrayOf("12-Hour (1:30 PM)", "24-Hour (13:30)")
        val currentFormatLabel = if (is24Hour) "24-Hour (13:30)" else "12-Hour (1:30 PM)"
        chipFlow(timeFormats, currentFormatLabel) { sel ->
            is24Hour = sel.startsWith("24")
            Prefs.set24HourFormat(is24Hour)
            render()
        }

        // Live Clock Preview in Selected Timezone
        val tz = TimeZone.getTimeZone(selectedTimezoneId)
        val previewCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(20), dp(14), dp(20), dp(14))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = dp(14)
                bottomMargin = dp(14)
            }
        }

        val sdfTime = SimpleDateFormat(if (is24Hour) "HH:mm" else "h:mm a", Locale.getDefault()).apply { timeZone = tz }
        val sdfDate = SimpleDateFormat("EEEE, MMMM d, yyyy", Locale.getDefault()).apply { timeZone = tz }
        val now = Date()

        val timePreview = TextView(this).apply {
            text = sdfTime.format(now)
            textSize = 28f
            typeface = ResourcesCompat.getFont(this@OnboardingActivity, R.font.space_grotesk_semibold)
            setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
        }
        val datePreview = TextView(this).apply {
            text = "${sdfDate.format(now)} • Time zone: ${tz.id}"
            textSize = 14f
            typeface = fontMedium
            setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.muted))
        }
        previewCard.addView(timePreview)
        previewCard.addView(datePreview)
        container.addView(previewCard)

        // Timezone list chips
        val tzLabel = TextView(this).apply {
            text = "SELECT TIME ZONE"
            textSize = 13f
            typeface = fontSemibold
            setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.subtle))
            letterSpacing = 0.06f
            setPadding(0, dp(6), 0, dp(8))
        }
        container.addView(tzLabel)

        val timezoneNames = resources.getStringArray(R.array.frame_timezones)
        val timezoneIds = resources.getStringArray(R.array.frame_timezone_ids)

        // Find active selection index
        var selectedName = timezoneNames.firstOrNull() ?: "New York (EST UTC-5)"
        timezoneIds.forEachIndexed { index, id ->
            if (id == selectedTimezoneId && index < timezoneNames.size) {
                selectedName = timezoneNames[index]
            }
        }

        chipFlow(timezoneNames, selectedName) { pickedName ->
            val idx = timezoneNames.indexOf(pickedName)
            if (idx in timezoneIds.indices) {
                selectedTimezoneId = timezoneIds[idx]
                Prefs.setTimezoneId(selectedTimezoneId)
                render()
            }
        }
    }

    private fun chipFlow(options: Array<String>, selected: String, onPick: (String) -> Unit) {
        val fontMedium = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_medium)
        val fontSemibold = ResourcesCompat.getFont(this, R.font.ibm_plex_sans_semibold)
        var row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }

        options.forEachIndexed { i, label ->
            if (i > 0 && i % 4 == 0) {
                binding.stepContent.addView(row)
                row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    setPadding(0, dp(8), 0, 0)
                }
            }
            val isSelected = label == selected
            val btn = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                text = label
                isAllCaps = false
                textSize = 14f
                typeface = if (isSelected) fontSemibold else fontMedium
                strokeWidth = dp(1)
                if (isSelected) {
                    backgroundTintList = ColorStateList.valueOf(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
                    setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.on_gold))
                    strokeColor = ColorStateList.valueOf(ContextCompat.getColor(this@OnboardingActivity, R.color.accent))
                } else {
                    backgroundTintList = ColorStateList.valueOf(ContextCompat.getColor(this@OnboardingActivity, R.color.panel))
                    setTextColor(ContextCompat.getColor(this@OnboardingActivity, R.color.ink))
                    strokeColor = ColorStateList.valueOf(ContextCompat.getColor(this@OnboardingActivity, R.color.divider))
                }
                cornerRadius = dp(14)
                setPadding(dp(18), dp(10), dp(18), dp(10))
                setOnClickListener { onPick(label) }
            }
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply { marginEnd = dp(10) }
            row.addView(btn, lp)
        }
        binding.stepContent.addView(row)
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()
}
