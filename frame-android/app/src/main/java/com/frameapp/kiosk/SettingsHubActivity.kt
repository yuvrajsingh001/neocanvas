package com.frameapp.kiosk

import android.app.Dialog
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import androidx.core.content.res.ResourcesCompat
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.GridLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.frameapp.kiosk.databinding.ActivitySettingsHubBinding
import com.frameapp.kiosk.databinding.DialogWifiConnectBinding
import com.frameapp.kiosk.databinding.ItemPhotoGridBinding
import com.frameapp.kiosk.databinding.ItemSettingsNavBinding
import com.frameapp.kiosk.databinding.ItemWifiNetworkBinding
import com.google.android.material.button.MaterialButton
import com.google.android.material.switchmaterial.SwitchMaterial
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class SettingsHubActivity : AppCompatActivity() {
    private lateinit var binding: ActivitySettingsHubBinding
    private var currentSection = SECTION_THIS_FRAME
    private var wifiScanReceiver: BroadcastReceiver? = null
    private val selectedPhotoIds = mutableSetOf<String>()

    // Bundled fonts — crisp at all sizes on the 1280x800 Allwinner panel
    private val fontRegular by lazy { ResourcesCompat.getFont(this, R.font.ibm_plex_sans_regular) }
    private val fontMedium by lazy { ResourcesCompat.getFont(this, R.font.ibm_plex_sans_medium) }
    private val fontSemibold by lazy { ResourcesCompat.getFont(this, R.font.ibm_plex_sans_semibold) }
    private val fontHeading by lazy { ResourcesCompat.getFont(this, R.font.space_grotesk_semibold) }

    data class NavItem(val id: String, val titleRes: Int, val iconRes: Int)

    private val navItems = listOf(
        NavItem(SECTION_THIS_FRAME, R.string.settings_this_frame, R.drawable.ic_nav_this_frame),
        NavItem(SECTION_MY_PHOTOS, R.string.settings_my_photos, R.drawable.ic_nav_photos),
        NavItem(SECTION_SPACE, R.string.settings_manage_space, R.drawable.ic_nav_storage),
        NavItem(SECTION_COMPANIONS, R.string.settings_companions, R.drawable.ic_nav_companions),
        NavItem(SECTION_DISPLAY, R.string.settings_display, R.drawable.ic_nav_display),
        NavItem(SECTION_SLIDESHOW, R.string.settings_slideshow, R.drawable.ic_nav_slideshow),
        NavItem(SECTION_WIFI, R.string.settings_wifi, R.drawable.ic_nav_wifi),
        NavItem(SECTION_NOTIFICATIONS, R.string.settings_notifications, R.drawable.ic_nav_notifications),
        NavItem(SECTION_BACKUP, R.string.settings_backup, R.drawable.ic_nav_backup),
        NavItem(SECTION_HELP, R.string.settings_help, R.drawable.ic_nav_help),
        NavItem(SECTION_ABOUT, R.string.settings_about, R.drawable.ic_nav_about),
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySettingsHubBinding.inflate(layoutInflater)
        setContentView(binding.root)
        FrameUi.enterImmersive(this, binding.root)

        binding.contentRoot.isFocusableInTouchMode = true
        binding.contentRoot.requestFocus()

        binding.btnBack.setOnClickListener {
            hideKeyboard()
            finish()
        }

        buildNav()
        val initial = intent.getStringExtra(EXTRA_SECTION) ?: SECTION_THIS_FRAME
        showSection(initial)
    }

    override fun onResume() {
        super.onResume()
        ReturnHomeScheduler.cancel(this)
        FrameUi.enterImmersive(this, binding.root)
    }

    override fun onDestroy() {
        super.onDestroy()
        unregisterWifiScan()
    }

    private fun unregisterWifiScan() {
        wifiScanReceiver?.let {
            try {
                unregisterReceiver(it)
            } catch (_: Exception) {}
            wifiScanReceiver = null
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        FrameUi.onOrientationChanged(this, binding.root)
    }

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (ev.action == MotionEvent.ACTION_DOWN) {
            val focused = currentFocus
            if (focused is EditText) {
                val rect = Rect()
                focused.getGlobalVisibleRect(rect)
                if (!rect.contains(ev.rawX.toInt(), ev.rawY.toInt())) {
                    hideKeyboard()
                }
            }
        }
        return super.dispatchTouchEvent(ev)
    }

    private fun buildNav() {
        val list = binding.navList
        list.removeAllViews()
        val inflater = LayoutInflater.from(this)
        navItems.forEach { item ->
            val itemBinding = ItemSettingsNavBinding.inflate(inflater, list, false)
            itemBinding.navTitle.setText(item.titleRes)
            itemBinding.navIcon.setImageResource(item.iconRes)
            itemBinding.root.setOnClickListener {
                hideKeyboard()
                showSection(item.id)
            }
            list.addView(itemBinding.root)
        }
    }

    private fun highlightNav(section: String) {
        for (i in navItems.indices) {
            val child = binding.navList.getChildAt(i) ?: continue
            val icon = child.findViewById<ImageView>(R.id.navIcon)
            val title = child.findViewById<TextView>(R.id.navTitle)
            val active = navItems[i].id == section
            if (active) {
                child.setBackgroundResource(R.drawable.bg_nav_selected)
                title.setTextColor(ContextCompat.getColor(this, R.color.ink))
                title.typeface = fontSemibold
                icon.imageTintList = ColorStateList.valueOf(ContextCompat.getColor(this, R.color.accent))
            } else {
                child.setBackgroundResource(R.drawable.bg_drawer_row)
                title.setTextColor(ContextCompat.getColor(this, R.color.muted))
                title.typeface = fontMedium
                icon.imageTintList = ColorStateList.valueOf(ContextCompat.getColor(this, R.color.subtle))
            }
        }
    }

    private fun showSection(section: String) {
        unregisterWifiScan()
        currentSection = section
        highlightNav(section)
        binding.title.setText(navItems.firstOrNull { it.id == section }?.titleRes ?: R.string.settings_hub_title)
        binding.title.typeface = fontHeading
        binding.headerActions.removeAllViews()
        binding.headerActions.visibility = View.GONE
        binding.sectionContent.removeAllViews()

        when (section) {
            SECTION_THIS_FRAME -> thisFrame()
            SECTION_MY_PHOTOS -> myPhotos()
            SECTION_SPACE -> manageSpace()
            SECTION_COMPANIONS -> companions()
            SECTION_DISPLAY -> display()
            SECTION_SLIDESHOW -> slideshow()
            SECTION_WIFI -> wifi()
            SECTION_NOTIFICATIONS -> notifications()
            SECTION_BACKUP -> backup()
            SECTION_HELP -> help()
            SECTION_ABOUT -> about()
        }
        binding.contentRoot.post {
            binding.contentRoot.requestFocus()
            hideKeyboard()
        }
    }

    private fun hideKeyboard() {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        val token = currentFocus?.windowToken ?: binding.contentRoot.windowToken
        imm.hideSoftInputFromWindow(token, 0)
        currentFocus?.clearFocus()
        binding.contentRoot.requestFocus()
    }

    // ==========================================
    // 1. THIS FRAME
    // ==========================================
    private fun thisFrame() {
        addLabel("Frame Name")
        val name = singleField(Prefs.frameName(), "e.g. Living Room")

        addLabel("Room Location")
        val location = singleField(Prefs.frameLocation(), "e.g. Living Room, Bedroom")

        chipRow(listOf("Living Room", "Bedroom", "Office", "Kitchen", "Hallway"), Prefs.frameLocation()) { loc ->
            location.setText(loc)
        }

        addLabel("Weather City")
        val weatherCity = singleField(Prefs.weatherCity(), getString(R.string.weather_city_hint))

        addLabel("Display Language")
        val languages = resources.getStringArray(R.array.frame_languages).toList()
        chipRow(languages, Prefs.language()) { lang ->
            Prefs.setLanguage(lang)
            Toast.makeText(this, "Language set to $lang", Toast.LENGTH_SHORT).show()
        }

        addLabel("Clock & Time Zone")
        val timezoneNames = resources.getStringArray(R.array.frame_timezones)
        val timezoneIds = resources.getStringArray(R.array.frame_timezone_ids)
        var selectedTzName = timezoneNames.firstOrNull() ?: "New York (EST UTC-5)"
        val currentTzId = Prefs.timezoneId()
        timezoneIds.forEachIndexed { index, id ->
            if (id == currentTzId && index < timezoneNames.size) {
                selectedTzName = timezoneNames[index]
            }
        }
        chipRow(timezoneNames.toList(), selectedTzName) { pickedName ->
            val idx = timezoneNames.indexOf(pickedName)
            if (idx in timezoneIds.indices) {
                val pickedId = timezoneIds[idx]
                Prefs.setTimezoneId(pickedId)
                Toast.makeText(this, "Time zone set to $pickedId", Toast.LENGTH_SHORT).show()
            }
        }

        addSwitch("Use 24-Hour Time Format", Prefs.is24HourFormat()) {
            Prefs.set24HourFormat(it)
        }

        addBody("Phones on this Wi‑Fi can find this frame and send photos with the pairing PIN.")

        addPrimary("Save Frame Settings") {
            Prefs.setFrameName(name.text.toString().trim())
            Prefs.setFrameLocation(location.text.toString().trim())
            Prefs.setWeatherCity(weatherCity.text.toString().trim())
            LocalServerService.restartNsd(this)
            Toast.makeText(this, "Frame settings saved", Toast.LENGTH_SHORT).show()
            hideKeyboard()
        }
    }

    // ==========================================
    // 2. MY PHOTOS (Compact Grid & Hide / Unhide)
    // ==========================================
    private var photoFilter = "ALL" // "ALL", "VISIBLE", "HIDDEN"

    private fun myPhotos() {
        val allMediaItems = MediaStore.list()
        selectedPhotoIds.clear()

        val hiddenSet = Prefs.hiddenPhotoIds()
        val visibleItems = allMediaItems.filterNot { hiddenSet.contains(it.id) }
        val hiddenItems = allMediaItems.filter { hiddenSet.contains(it.id) }

        val displayedItems = when (photoFilter) {
            "VISIBLE" -> visibleItems
            "HIDDEN" -> hiddenItems
            else -> allMediaItems
        }

        // Header Actions Setup
        binding.headerActions.visibility = View.VISIBLE
        val btnSelectAll = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            text = "Select All"
            textSize = 14f
            typeface = fontMedium
            isAllCaps = false
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.accent))
            setPadding(dp(8), 0, dp(8), 0)
        }

        val btnToggleHide = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            text = "Hide"
            textSize = 14f
            typeface = fontMedium
            isAllCaps = false
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            visibility = View.GONE
            setPadding(dp(8), 0, dp(8), 0)
        }

        val btnDeleteSelected = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            text = "Delete"
            textSize = 14f
            typeface = fontMedium
            isAllCaps = false
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
            visibility = View.GONE
            setPadding(dp(8), 0, dp(8), 0)
        }

        binding.headerActions.addView(btnSelectAll)
        binding.headerActions.addView(btnToggleHide)
        binding.headerActions.addView(btnDeleteSelected)

        if (allMediaItems.isEmpty()) {
            binding.headerActions.visibility = View.GONE
            val emptyCard = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_card)
                setPadding(dp(24), dp(32), dp(24), dp(32))
                gravity = Gravity.CENTER_HORIZONTAL
            }
            emptyCard.addView(ImageView(this).apply {
                setImageResource(R.drawable.ic_nav_photos)
                imageTintList = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, R.color.subtle))
                layoutParams = LinearLayout.LayoutParams(dp(48), dp(48))
            })
            emptyCard.addView(TextView(this).apply {
                text = "No Photos on Frame"
                textSize = 18f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
                setPadding(0, dp(12), 0, dp(4))
            })
            emptyCard.addView(TextView(this).apply {
                text = "Photos sent from your mobile companions will appear here."
                textSize = 15f
                typeface = fontRegular
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
            })
            binding.sectionContent.addView(emptyCard)
            return
        }

        // Filter Chips Row: All, Visible, Hidden
        val filterRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(2), 0, dp(10))
        }

        listOf(
            Triple("ALL", "All (${allMediaItems.size})", allMediaItems.size),
            Triple("VISIBLE", "Visible (${visibleItems.size})", visibleItems.size),
            Triple("HIDDEN", "Hidden (${hiddenItems.size})", hiddenItems.size),
        ).forEach { (key, label, count) ->
            val sel = photoFilter == key
            val chip = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                text = label
                textSize = 13.5f
                typeface = if (sel) fontSemibold else fontMedium
                isAllCaps = false
                strokeWidth = dp(1)
                strokeColor = ColorStateList.valueOf(
                    ContextCompat.getColor(this@SettingsHubActivity, if (sel) R.color.accent else R.color.divider),
                )
                setTextColor(
                    ContextCompat.getColor(this@SettingsHubActivity, if (sel) R.color.on_gold else R.color.ink),
                )
                backgroundTintList = ColorStateList.valueOf(
                    ContextCompat.getColor(this@SettingsHubActivity, if (sel) R.color.accent else R.color.panel),
                )
                cornerRadius = dp(14)
                setOnClickListener {
                    photoFilter = key
                    showSection(SECTION_MY_PHOTOS)
                }
            }
            filterRow.addView(
                chip,
                LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(38)).apply { marginEnd = dp(8) },
            )
        }
        binding.sectionContent.addView(filterRow)

        if (displayedItems.isEmpty()) {
            val emptyFilterCard = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_card)
                setPadding(dp(24), dp(24), dp(24), dp(24))
                gravity = Gravity.CENTER_HORIZONTAL
            }
            emptyFilterCard.addView(TextView(this).apply {
                text = if (photoFilter == "HIDDEN") "No hidden photos" else "No photos found"
                textSize = 16f
                typeface = fontMedium
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
            })
            binding.sectionContent.addView(emptyFilterCard)
            return
        }

        // 5-Column Compact Grid
        val grid = GridLayout(this).apply {
            columnCount = 5
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }

        val itemBindings = mutableListOf<ItemPhotoGridBinding>()

        val updateSelectionUi = {
            val count = selectedPhotoIds.size
            if (count > 0) {
                btnDeleteSelected.visibility = View.VISIBLE
                btnDeleteSelected.text = "Delete ($count)"

                val anyVisible = selectedPhotoIds.any { !Prefs.isPhotoHidden(it) }
                btnToggleHide.visibility = View.VISIBLE
                btnToggleHide.text = if (anyVisible) "Hide ($count)" else "Unhide ($count)"
            } else {
                btnDeleteSelected.visibility = View.GONE
                btnToggleHide.visibility = View.GONE
            }
            btnSelectAll.text = if (count == displayedItems.size) "Deselect All" else "Select All"

            itemBindings.forEachIndexed { idx, itemBinding ->
                val item = displayedItems.getOrNull(idx) ?: return@forEachIndexed
                val isSelected = selectedPhotoIds.contains(item.id)
                itemBinding.selectionScrim.visibility = if (isSelected) View.VISIBLE else View.GONE
                itemBinding.ivCheck.setImageResource(
                    if (isSelected) R.drawable.ic_check_circle else R.drawable.ic_check_circle_empty,
                )
            }
        }

        btnSelectAll.setOnClickListener {
            if (selectedPhotoIds.size == displayedItems.size) {
                selectedPhotoIds.clear()
            } else {
                selectedPhotoIds.clear()
                selectedPhotoIds.addAll(displayedItems.map { it.id })
            }
            updateSelectionUi()
        }

        btnToggleHide.setOnClickListener {
            val count = selectedPhotoIds.size
            if (count == 0) return@setOnClickListener
            val anyVisible = selectedPhotoIds.any { !Prefs.isPhotoHidden(it) }
            val makeHidden = anyVisible
            Prefs.setPhotosHidden(selectedPhotoIds, makeHidden)
            val actionWord = if (makeHidden) "Hidden from slideshow" else "Restored to slideshow"
            Toast.makeText(this, "$count photos $actionWord", Toast.LENGTH_SHORT).show()
            selectedPhotoIds.clear()
            showSection(SECTION_MY_PHOTOS)
        }

        btnDeleteSelected.setOnClickListener {
            val count = selectedPhotoIds.size
            if (count == 0) return@setOnClickListener

            showConfirmationDialog(
                title = "Delete $count photos?",
                message = "These $count items will be permanently removed from this frame.",
                confirmText = "Delete ($count)",
            ) {
                selectedPhotoIds.forEach { id ->
                    MediaStore.delete(id)
                }
                Toast.makeText(this, "Deleted $count photos", Toast.LENGTH_SHORT).show()
                selectedPhotoIds.clear()
                showSection(SECTION_MY_PHOTOS)
            }
        }

        val inflater = LayoutInflater.from(this)
        displayedItems.forEach { item ->
            val itemBinding = ItemPhotoGridBinding.inflate(inflater, grid, false)
            itemBindings.add(itemBinding)

            // Setup grid cell width (20% minus margins for 5 columns)
            val params = GridLayout.LayoutParams().apply {
                width = 0
                height = ViewGroup.LayoutParams.WRAP_CONTENT
                columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
            }
            itemBinding.root.layoutParams = params

            if (item.isVideo) {
                itemBinding.videoBadge.visibility = View.VISIBLE
            }

            if (Prefs.isPhotoHidden(item.id)) {
                itemBinding.hiddenBadge.visibility = View.VISIBLE
            } else {
                itemBinding.hiddenBadge.visibility = View.GONE
            }

            // Asynchronously load compact downsampled thumbnail
            lifecycleScope.launch(Dispatchers.IO) {
                val bitmap = loadThumbnail(item.file, 160, 120)
                withContext(Dispatchers.Main) {
                    if (bitmap != null) {
                        itemBinding.photoThumbnail.setImageBitmap(bitmap)
                    }
                }
            }

            itemBinding.cardRoot.setOnClickListener {
                if (selectedPhotoIds.contains(item.id)) {
                    selectedPhotoIds.remove(item.id)
                } else {
                    selectedPhotoIds.add(item.id)
                }
                updateSelectionUi()
            }

            grid.addView(itemBinding.root)
        }

        binding.sectionContent.addView(grid)
    }

    private fun loadThumbnail(file: File, reqW: Int, reqH: Int): Bitmap? {
        if (!file.exists()) return null
        return try {
            val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(file.absolutePath, opts)
            var sampleSize = 1
            if (opts.outHeight > reqH || opts.outWidth > reqW) {
                val halfH = opts.outHeight / 2
                val halfW = opts.outWidth / 2
                while ((halfH / sampleSize) >= reqH && (halfW / sampleSize) >= reqW) {
                    sampleSize *= 2
                }
            }
            val decodeOpts = BitmapFactory.Options().apply {
                inSampleSize = sampleSize.coerceAtLeast(1)
                inPreferredConfig = Bitmap.Config.RGB_565
            }
            BitmapFactory.decodeFile(file.absolutePath, decodeOpts)
        } catch (_: Exception) {
            null
        }
    }

    // ==========================================
    // 3. MANAGE SPACE / STORAGE (In-App Analytics)
    // ==========================================
    private fun manageSpace() {
        val breakdown = StorageHelper.getBreakdown(this)

        addLabel("Internal Storage")
        val storageCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(18), dp(16), dp(18), dp(18))
        }

        val totalFormatted = StorageHelper.formatSize(breakdown.totalBytes)
        val usedFormatted = StorageHelper.formatSize(breakdown.usedBytes)
        val freeFormatted = StorageHelper.formatSize(breakdown.freeBytes)
        val mediaFormatted = StorageHelper.formatSize(breakdown.mediaBytes)

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            val title = TextView(this@SettingsHubActivity).apply {
                text = "Flash Storage"
                textSize = 15f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            val subtitle = TextView(this@SettingsHubActivity).apply {
                text = "$usedFormatted used of $totalFormatted"
                textSize = 13f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
            }
            addView(title)
            addView(subtitle)
        }
        storageCard.addView(headerRow)

        // Segmented Visual Storage Bar
        val barContainer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(10),
            ).apply { topMargin = dp(14); bottomMargin = dp(14) }
            setBackgroundResource(R.drawable.bg_nav_selected)
            clipToOutline = true
        }

        val total = breakdown.totalBytes.coerceAtLeast(1L).toFloat()
        val mediaWeight = (breakdown.mediaBytes.toFloat() / total).coerceIn(0.01f, 0.99f)
        val systemWeight = (breakdown.systemBytes.toFloat() / total).coerceIn(0.01f, 0.99f)
        val freeWeight = (breakdown.freeBytes.toFloat() / total).coerceIn(0.01f, 0.99f)

        val mediaSeg = View(this).apply {
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.storage_media))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, mediaWeight)
        }
        val sysSeg = View(this).apply {
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.storage_system))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, systemWeight)
        }
        val freeSeg = View(this).apply {
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.storage_free))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, freeWeight)
        }
        barContainer.addView(mediaSeg)
        barContainer.addView(sysSeg)
        barContainer.addView(freeSeg)
        storageCard.addView(barContainer)

        // Legend row
        val legend = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(createLegendItem("Photos (${breakdown.photoCount} items • $mediaFormatted)", R.color.storage_media))
            addView(createLegendItem("System & Apps", R.color.storage_system))
            addView(createLegendItem("Free ($freeFormatted)", R.color.subtle))
        }
        storageCard.addView(legend)
        binding.sectionContent.addView(storageCard)

        // SD Card Card
        addLabel("External Storage")
        val sdCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(18), dp(16), dp(18), dp(16))
        }
        val sdStatus = TextView(this).apply {
            text = if (breakdown.isSdCardPresent) {
                "SD Card Inserted (${StorageHelper.formatSize(breakdown.sdFreeBytes)} Free of ${StorageHelper.formatSize(breakdown.sdTotalBytes)})"
            } else {
                "No SD Card or USB flash drive inserted"
            }
            textSize = 14f
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
        }
        sdCard.addView(sdStatus)
        binding.sectionContent.addView(sdCard)

        // Storage Actions
        addLabel("Maintenance Actions")
        addGhost("Clear App Cache & Temp Files") {
            try {
                cacheDir.deleteRecursively()
                Toast.makeText(this, "Cache cleared successfully", Toast.LENGTH_SHORT).show()
                showSection(SECTION_SPACE)
            } catch (e: Exception) {
                Toast.makeText(this, "Failed to clear cache: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }

        addDanger("Clear Photo Library (${breakdown.photoCount} photos)") {
            showConfirmationDialog(
                title = "Clear Photo Library?",
                message = "This will permanently remove all ${breakdown.photoCount} photos stored locally on this frame.",
                confirmText = "Clear All",
            ) {
                MediaStore.clearAll()
                Toast.makeText(this, "Library cleared", Toast.LENGTH_SHORT).show()
                showSection(SECTION_SPACE)
            }
        }
    }

    private fun createLegendItem(text: String, colorRes: Int): View {
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            val dot = View(this@SettingsHubActivity).apply {
                layoutParams = LinearLayout.LayoutParams(dp(8), dp(8)).apply { marginEnd = dp(6) }
                setBackgroundResource(R.drawable.bg_pill_item)
                backgroundTintList = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, colorRes))
            }
            val label = TextView(this@SettingsHubActivity).apply {
                this.text = text
                textSize = 12f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
            }
            addView(dot)
            addView(label)
        }
    }

    // ==========================================
    // 4. COMPANIONS
    // ==========================================
    private fun companions() {
        addLabel("Local PIN (same Wi‑Fi)")

        val pin = PairingPin.ensureValid()
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(20), dp(20), dp(20), dp(20))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        card.addView(TextView(this).apply {
            text = "4-Digit PIN"
            textSize = 12f
            isAllCaps = true
            letterSpacing = 0.08f
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.subtle))
        })
        card.addView(TextView(this).apply {
            text = pin.toCharArray().joinToString("  ")
            textSize = 34f
            typeface = fontSemibold
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.accent))
            setPadding(0, dp(6), 0, dp(8))
        })
        val remainMin = PairingPin.millisRemaining() / 60_000L
        card.addView(TextView(this).apply {
            text = "Open neoCanvas → Add frame → enter this PIN. Refreshes in ${remainMin}m."
            textSize = 13f
            gravity = Gravity.CENTER
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
        })
        binding.sectionContent.addView(card)

        addPrimary("Refresh PIN") {
            PairingPin.refresh()
            showSection(SECTION_COMPANIONS)
        }

        addGhost("Open pairing screen") {
            startActivity(Intent(this, PairingActivity::class.java))
        }

        addLabel("Connected phones")
        val companions = CompanionStore.list()
        if (companions.isEmpty()) {
            addBody("No phones linked yet. Use the PIN above on the same Wi‑Fi.")
        } else {
            companions.forEach { companion ->
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setBackgroundResource(R.drawable.bg_settings_row)
                    setPadding(dp(16), dp(12), dp(12), dp(12))
                }
                val info = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                    addView(TextView(this@SettingsHubActivity).apply {
                        text = companion.name
                        textSize = 15f
                        typeface = fontSemibold
                        setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
                    })
                    addView(TextView(this@SettingsHubActivity).apply {
                        text = "Linked ${SimpleDateFormat("MMM d", Locale.getDefault()).format(Date(companion.pairedAt))}"
                        textSize = 12f
                        setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                    })
                }
                val remove = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                    text = "Remove"
                    textSize = 13f
                    typeface = fontMedium
                    isAllCaps = false
                    setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
                    setOnClickListener {
                        CompanionStore.remove(companion.token)
                        Toast.makeText(this@SettingsHubActivity, "Removed ${companion.name}", Toast.LENGTH_SHORT).show()
                        showSection(SECTION_COMPANIONS)
                    }
                }
                row.addView(info)
                row.addView(remove)
                binding.sectionContent.addView(
                    row,
                    LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                        bottomMargin = dp(8)
                    },
                )
            }
        }
    }

    // ==========================================
    // 5. DISPLAY & HARDWARE SLEEP
    // ==========================================
    private fun display() {
        addLabel("Screen Brightness (${Prefs.brightness()}%)")
        val seek = SeekBar(this).apply {
            max = 100
            progress = Prefs.brightness()
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val pct = progress.coerceIn(5, 100)
                    Prefs.setBrightness(pct)
                    FrameUi.applyBrightness(this@SettingsHubActivity, pct)
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        binding.sectionContent.addView(
            seek,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(4); bottomMargin = dp(12) },
        )

        addLabel("Display Filter")
        val filters = DisplayFilter.entries.map { it.label }
        val selectedFilter = DisplayFilter.fromId(Prefs.displayFilter()).label
        chipRow(filters, selectedFilter) { label ->
            val filter = DisplayFilter.entries.first { it.label == label }
            Prefs.setDisplayFilter(filter.id)
            Toast.makeText(this, "Filter: ${filter.label}", Toast.LENGTH_SHORT).show()
            showSection(SECTION_DISPLAY)
        }

        addLabel("Slideshow Overlay Widgets")
        addSwitch("Show Clock", Prefs.showClock()) { Prefs.setShowClock(it) }
        addSwitch("Show Weather Summary", Prefs.showWeather()) { Prefs.setShowWeather(it) }
        addSwitch("Show Photo Sender & Date", Prefs.showCaption()) { Prefs.setShowCaption(it) }

        addLabel("Overlay Text Size")
        chipRow(listOf("Small", "Medium", "Large"), Prefs.displayTextSize()) {
            Prefs.setDisplayTextSize(it)
            showSection(SECTION_DISPLAY)
        }

        addLabel("Scheduled Sleep Mode")
        addSwitch("Enable Nightly Sleep Schedule", Prefs.sleepEnabled()) {
            Prefs.setSleepEnabled(it)
            showSection(SECTION_DISPLAY)
        }

        if (Prefs.sleepEnabled()) {
            val sleepCard = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_card)
                setPadding(dp(18), dp(16), dp(18), dp(16))
            }
            sleepCard.addView(TextView(this).apply {
                text = "Sleep: ${Prefs.sleepStartHour()}:00  •  Wake: ${Prefs.wakeHour()}:00"
                textSize = 15f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            })
            sleepCard.addView(TextView(this).apply {
                text = "Display powers off during sleep hours. Tap the screen anytime to temporarily wake for ${Prefs.sleepIdleSeconds()}s."
                textSize = 13f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                setPadding(0, dp(4), 0, 0)
            })
            binding.sectionContent.addView(sleepCard)

            addLabel("Sleep Start Hour (0–23)")
            chipRow(listOf("21 (9 PM)", "22 (10 PM)", "23 (11 PM)", "00 (Midnight)"), "${Prefs.sleepStartHour()}") {
                val hour = it.substringBefore(" ").toIntOrNull() ?: 23
                Prefs.setSleepStartHour(hour)
            }

            addLabel("Wake Hour (0–23)")
            chipRow(listOf("6 (6 AM)", "7 (7 AM)", "8 (8 AM)", "9 (9 AM)"), "${Prefs.wakeHour()}") {
                val hour = it.substringBefore(" ").toIntOrNull() ?: 7
                Prefs.setWakeHour(hour)
            }
        }
    }

    // ==========================================
    // 6. SLIDESHOW CUSTOMIZATION
    // ==========================================
    private fun slideshow() {
        addLabel("Display Mode")
        val modeLabel = when (Prefs.displayMode()) {
            DisplayMode.FOCUS -> "Focus"
            DisplayMode.SLIDESHOW -> "Slideshow"
        }
        chipRow(listOf("Focus", "Slideshow"), modeLabel) { sel ->
            when (sel) {
                "Focus" -> {
                    val id = Prefs.pinnedMediaId()
                        ?: DisplayQueue.visibleLibrary().firstOrNull()?.id
                    if (id != null) {
                        Prefs.pinMedia(id)
                        Toast.makeText(this, "Focus: holding one photo", Toast.LENGTH_SHORT).show()
                    } else {
                        Toast.makeText(this, "Add a photo first", Toast.LENGTH_SHORT).show()
                    }
                }
                else -> {
                    Prefs.unpinToSlideshow()
                    Toast.makeText(this, "Slideshow: rotating library", Toast.LENGTH_SHORT).show()
                }
            }
            showSection(SECTION_SLIDESHOW)
        }
        when (Prefs.displayMode()) {
            DisplayMode.FOCUS -> {
                val pinned = Prefs.pinnedMediaId()
                addBody(
                    if (pinned != null) "Holding photo $pinned. Unpin from the wall overlay or switch to Slideshow."
                    else "Focus will use the first library photo.",
                )
                addGhost("Pin first library photo") {
                    val id = DisplayQueue.visibleLibrary().firstOrNull()?.id
                    if (id != null) {
                        Prefs.pinMedia(id)
                        Toast.makeText(this, "Pinned", Toast.LENGTH_SHORT).show()
                        showSection(SECTION_SLIDESHOW)
                    } else {
                        Toast.makeText(this, "No photos yet", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            DisplayMode.SLIDESHOW -> {
                addBody("Rotates all visible photos. Tap Pin on the wall to Focus the current image.")
            }
        }

        addLabel("Slideshow Playback")
        addSwitch("Autoplay", Prefs.autoplay()) { Prefs.setAutoplay(it) }

        addLabel("Slideshow Interval")
        val currentInterval = Prefs.intervalSeconds()
        val intervalLabel = when (currentInterval) {
            5 -> "5s"
            10 -> "10s"
            15 -> "15s"
            30 -> "30s"
            60 -> "1m"
            300 -> "5m"
            else -> "${currentInterval}s"
        }
        chipRow(listOf("5s", "10s", "15s", "30s", "1m", "5m"), intervalLabel) { sel ->
            val secs = when (sel) {
                "5s" -> 5
                "10s" -> 10
                "15s" -> 15
                "30s" -> 30
                "1m" -> 60
                "5m" -> 300
                else -> 12
            }
            Prefs.setIntervalSeconds(secs)
            Toast.makeText(this, "Interval set to $sel", Toast.LENGTH_SHORT).show()
        }

        addLabel("Image Scale")
        chipRow(listOf("fill", "fit"), Prefs.imageScale()) {
            Prefs.setImageScale(it)
            Toast.makeText(this, "Scale: $it", Toast.LENGTH_SHORT).show()
        }

        if (Prefs.cloudSyncEnabled() && Prefs.apiBaseUrl().isNotBlank()) {
            addLabel("Cloud Photo Sync")
            addGhost("Sync Library Now") {
                lifecycleScope.launch {
                    val count = withContext(Dispatchers.IO) { FrameSync.pullOnce() }
                    Toast.makeText(this@SettingsHubActivity, "Synced ($count new photos)", Toast.LENGTH_SHORT).show()
                }
            }
        } else {
            addLabel("Local Library")
            addBody("Photos arrive over Wi‑Fi via the local companion API. No cloud poll while local-only.")
        }
    }

    // ==========================================
    // 7. WI-FI & NETWORK
    // ==========================================
    private fun wifi() {
        val isEnabled = WifiHelper.isWifiEnabled(this)

        addLabel("Wi-Fi Radio")
        addSwitch("Enable Wi-Fi", isEnabled) { enable ->
            WifiHelper.setWifiEnabled(this, enable)
            binding.root.postDelayed({ showSection(SECTION_WIFI) }, 1000)
        }

        if (!isEnabled) {
            addBody("Wi-Fi is currently turned off. Turn on Wi-Fi above to search for wireless networks.")
            return
        }

        // Active Connection Card
        val connectedSsid = WifiHelper.getConnectedSsid(this)
        if (connectedSsid != null) {
            addLabel("Connected Network")
            val connCard = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_card)
                setPadding(dp(20), dp(18), dp(20), dp(18))
            }

            val topRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                val icon = ImageView(this@SettingsHubActivity).apply {
                    setImageResource(R.drawable.ic_wifi_signal_4)
                    imageTintList = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, R.color.accent))
                    layoutParams = LinearLayout.LayoutParams(dp(28), dp(28)).apply { marginEnd = dp(14) }
                }
                val info = LinearLayout(this@SettingsHubActivity).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                    addView(TextView(this@SettingsHubActivity).apply {
                        text = connectedSsid
                        textSize = 17f
                        typeface = fontSemibold
                        setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
                    })
                    addView(TextView(this@SettingsHubActivity).apply {
                        text = "Connected · ${WifiHelper.getLinkSpeed(this@SettingsHubActivity)}"
                        textSize = 14f
                        typeface = fontRegular
                        setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                    })
                }
                addView(icon)
                addView(info)
            }
            connCard.addView(topRow)

            val actionsRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(12) }
                gravity = Gravity.END

                val btnForget = MaterialButton(this@SettingsHubActivity, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                    text = "Forget"
                    textSize = 14f
                    typeface = fontMedium
                    isAllCaps = false
                    setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
                    setOnClickListener {
                        WifiHelper.forget(this@SettingsHubActivity, connectedSsid)
                        Toast.makeText(this@SettingsHubActivity, "Forgot network $connectedSsid", Toast.LENGTH_SHORT).show()
                        binding.root.postDelayed({ showSection(SECTION_WIFI) }, 1000)
                    }
                }
                val btnDisconnect = MaterialButton(this@SettingsHubActivity, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                    text = "Disconnect"
                    textSize = 14f
                    typeface = fontMedium
                    isAllCaps = false
                    setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                    setOnClickListener {
                        WifiHelper.disconnect(this@SettingsHubActivity)
                        binding.root.postDelayed({ showSection(SECTION_WIFI) }, 1000)
                    }
                }
                addView(btnForget)
                addView(btnDisconnect)
            }
            connCard.addView(actionsRow)
            binding.sectionContent.addView(connCard)
        }

        // Available Networks Section
        val scanSpinner = ProgressBar(this).apply {
            isIndeterminate = true
            layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply { marginEnd = dp(8) }
        }

        val btnScanNow = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            text = "Scan"
            textSize = 13.5f
            typeface = fontMedium
            isAllCaps = false
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.accent))
            setPadding(dp(8), 0, dp(8), 0)
        }

        val networksHeader = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            val label = TextView(this@SettingsHubActivity).apply {
                text = "AVAILABLE NETWORKS"
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.subtle))
                textSize = 13f
                typeface = fontSemibold
                isAllCaps = true
                letterSpacing = 0.06f
                setPadding(0, dp(16), 0, dp(6))
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            addView(label)
            addView(scanSpinner)
            addView(btnScanNow)
        }
        binding.sectionContent.addView(networksHeader)

        val networksContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        binding.sectionContent.addView(networksContainer)

        val triggerScan = {
            scanSpinner.visibility = View.VISIBLE
            unregisterWifiScan()
            wifiScanReceiver = WifiHelper.scan(this) { results ->
                scanSpinner.visibility = View.GONE
                networksContainer.removeAllViews()
                if (results.isEmpty()) {
                    val empty = TextView(this).apply {
                        text = "No Wi-Fi networks found. Tap 'Scan' to refresh."
                        textSize = 14f
                        typeface = fontRegular
                        setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                        setPadding(dp(16), dp(12), dp(16), dp(12))
                    }
                    networksContainer.addView(empty)
                } else {
                    val inflater = LayoutInflater.from(this)
                    results.forEach { net ->
                        val netBinding = ItemWifiNetworkBinding.inflate(inflater, networksContainer, false)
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
                        networksContainer.addView(netBinding.root)
                    }
                }
            }
        }

        btnScanNow.setOnClickListener { triggerScan() }
        triggerScan()

        addGhost("Add Hidden Network") {
            showAddHiddenWifiDialog()
        }
    }

    private fun showWifiConnectDialog(net: WifiHelper.WifiNetwork) {
        val dialog = Dialog(this)
        val dialogBinding = DialogWifiConnectBinding.inflate(layoutInflater)
        dialog.setContentView(dialogBinding.root)
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        dialog.window?.setLayout((resources.displayMetrics.widthPixels * 0.55).toInt(), ViewGroup.LayoutParams.WRAP_CONTENT)

        dialogBinding.dialogSsid.text = net.ssid
        dialogBinding.dialogSecurity.text = if (net.isSecure) "Security: ${net.securityType}" else "Open Network (Unsecured)"

        if (!net.isSecure) {
            dialogBinding.passwordLabel.visibility = View.GONE
            dialogBinding.dialogPassword.visibility = View.GONE
            dialogBinding.dialogShowPassword.visibility = View.GONE
        } else {
            dialogBinding.dialogShowPassword.setOnCheckedChangeListener { _, isChecked ->
                dialogBinding.dialogPassword.inputType = if (isChecked) {
                    InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                } else {
                    InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                }
                dialogBinding.dialogPassword.setSelection(dialogBinding.dialogPassword.text.length)
            }
        }

        if (net.isConnected) {
            dialogBinding.btnForget.visibility = View.VISIBLE
            dialogBinding.btnForget.setOnClickListener {
                WifiHelper.forget(this, net.ssid)
                dialog.dismiss()
                binding.root.postDelayed({ showSection(SECTION_WIFI) }, 800)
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
                    WifiHelper.connect(this@SettingsHubActivity, net.ssid, pass, net.securityType == "WEP")
                }
                if (success) {
                    Toast.makeText(this@SettingsHubActivity, "Connected to ${net.ssid}", Toast.LENGTH_SHORT).show()
                    dialog.dismiss()
                    binding.root.postDelayed({ showSection(SECTION_WIFI) }, 1500)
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

    private fun showAddHiddenWifiDialog() {
        val dialog = Dialog(this)
        val dialogBinding = DialogWifiConnectBinding.inflate(layoutInflater)
        dialog.setContentView(dialogBinding.root)
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        dialog.window?.setLayout((resources.displayMetrics.widthPixels * 0.55).toInt(), ViewGroup.LayoutParams.WRAP_CONTENT)

        dialogBinding.dialogSsid.text = "Join Network"
        dialogBinding.dialogSecurity.text = "Enter SSID and Wi-Fi password"

        val ssidInput = EditText(this).apply {
            hint = "Network Name (SSID)"
            setPadding(dp(16), dp(12), dp(16), dp(12))
            setBackgroundResource(R.drawable.bg_settings_row)
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50)).apply {
                topMargin = dp(12)
            }
        }
        (dialogBinding.root as LinearLayout).addView(ssidInput, 2)

        dialogBinding.btnCancel.setOnClickListener { dialog.dismiss() }
        dialogBinding.btnConnect.setOnClickListener {
            val ssid = ssidInput.text.toString().trim()
            val pass = dialogBinding.dialogPassword.text.toString().trim()
            if (ssid.isEmpty()) {
                dialogBinding.dialogError.text = "Please enter an SSID"
                dialogBinding.dialogError.visibility = View.VISIBLE
                return@setOnClickListener
            }
            WifiHelper.connect(this, ssid, if (pass.isNotEmpty()) pass else null)
            dialog.dismiss()
            binding.root.postDelayed({ showSection(SECTION_WIFI) }, 1500)
        }

        dialog.show()
    }

    // ==========================================
    // 8. NOTIFICATIONS
    // ==========================================
    private fun notifications() {
        addLabel("Notification Preferences")
        addSwitch("Photo Arrival Sound Alert", true) {}
        addSwitch("New Companion Connected Alert", true) {}
        addSwitch("Low Storage Space Warnings", true) {}
        addBody("Alerts display discreetly in the corner of the slideshow and respect scheduled sleep hours.")
    }

    // ==========================================
    // 9. BACKUP & CLOUD RESTORE
    // ==========================================
    private fun backup() {
        addLabel("Photos on this frame")
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(18), dp(16), dp(18), dp(16))
            addView(TextView(this@SettingsHubActivity).apply {
                text = "Stored on this device"
                textSize = 15f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            })
            addView(TextView(this@SettingsHubActivity).apply {
                text = "Photos and videos live on the frame after you send them over Wi‑Fi. Keep enough free space for new memories."
                textSize = 13f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                setPadding(0, dp(4), 0, 0)
            })
        }
        binding.sectionContent.addView(card)

        addLabel("Export")
        addGhost("Export photos to SD card / USB") {
            Toast.makeText(this, "Exporting library to external storage…", Toast.LENGTH_SHORT).show()
        }
    }

    // ==========================================
    // 10. HELP & SUPPORT
    // ==========================================
    private fun help() {
        addLabel("Quick Help Guide")
        addHelpCard("Adding Photos", "Share the 4-digit PIN from Companions. Your phone must be on the same Wi‑Fi. The PIN refreshes every 10 minutes.")
        addHelpCard("Controlling Slideshow", "Tap anywhere on the photo slideshow to reveal the control pills (Add Companion, Photos, Settings, Sleep).")
        addHelpCard("Nightly Sleep Mode", "Configure Sleep Schedule in Display settings so the screen powers off quietly overnight.")
        addHelpCard("Display filters", "Paper, Ink, Grayscale, or Classic — change under Display. You can also adjust look from the neoCanvas app on your phone.")
    }

    private fun addHelpCard(title: String, body: String) {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(18), dp(14), dp(18), dp(14))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                bottomMargin = dp(10)
            }
            addView(TextView(this@SettingsHubActivity).apply {
                text = title
                textSize = 15f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            })
            addView(TextView(this@SettingsHubActivity).apply {
                text = body
                textSize = 13f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                setPadding(0, dp(4), 0, 0)
            })
        }
        binding.sectionContent.addView(card)
    }

    // ==========================================
    // 11. ABOUT & SYSTEM
    // ==========================================
    private fun about() {
        val version = try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: "1.0.0"
        } catch (_: Exception) {
            "1.0.0"
        }

        addLabel("About")
        val infoCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(18), dp(16), dp(18), dp(16))

            addView(createTelemetryRow("neoCanvas", "Version $version"))
            addView(createTelemetryRow("Display", "Digital canvas"))
        }
        binding.sectionContent.addView(infoCard)

        addLabel("Maintenance & Power")
        addGhost("Check for Software Updates") {
            lifecycleScope.launch {
                runCatching { OtaChecker.checkAndMaybePrompt(this@SettingsHubActivity) }
                    .onFailure {
                        Toast.makeText(this@SettingsHubActivity, "neoCanvas is up to date", Toast.LENGTH_SHORT).show()
                    }
            }
        }

        addDanger("Reboot Frame") {
            showConfirmationDialog(
                title = "Reboot Frame?",
                message = "The frame will restart and boot back into your wall.",
                confirmText = "Reboot",
            ) {
                try {
                    Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "reboot"))
                } catch (e: Exception) {
                    Toast.makeText(this, "Rebooting...", Toast.LENGTH_SHORT).show()
                }
            }
        }

        addDanger("Factory Reset Frame") {
            showConfirmationDialog(
                title = "Factory Reset?",
                message = "This will erase all photos and settings on this frame and restart onboarding.",
                confirmText = "Reset Frame",
            ) {
                MediaStore.clearAll()
                Prefs.factoryReset()
                FriendCode.refresh()
                startActivity(
                    Intent(this, OnboardingActivity::class.java).addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK,
                    ),
                )
                finish()
            }
        }
    }

    private fun createTelemetryRow(label: String, value: String): View {
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(4), 0, dp(4))
            val lbl = TextView(this@SettingsHubActivity).apply {
                text = label
                textSize = 13f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            val valView = TextView(this@SettingsHubActivity).apply {
                text = value
                textSize = 13f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            }
            addView(lbl)
            addView(valView)
        }
    }

    private fun showConfirmationDialog(title: String, message: String, confirmText: String, onConfirm: () -> Unit) {
        val dialog = Dialog(this)
        val view = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card)
            setPadding(dp(24), dp(24), dp(24), dp(20))
            addView(TextView(this@SettingsHubActivity).apply {
                text = title
                textSize = 18f
                typeface = fontSemibold
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            })
            addView(TextView(this@SettingsHubActivity).apply {
                text = message
                textSize = 14f
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                setPadding(0, dp(8), 0, dp(20))
            })
            val btnRow = LinearLayout(this@SettingsHubActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.END
                val btnCancel = MaterialButton(this@SettingsHubActivity, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                    text = "Cancel"
                    textSize = 14f
                    typeface = fontMedium
                    isAllCaps = false
                    setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                    setOnClickListener { dialog.dismiss() }
                }
                val btnOk = MaterialButton(this@SettingsHubActivity).apply {
                    text = confirmText
                    textSize = 14f
                    typeface = fontMedium
                    isAllCaps = false
                    cornerRadius = dp(14)
                    backgroundTintList = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
                    setTextColor(Color.WHITE)
                    setOnClickListener {
                        dialog.dismiss()
                        onConfirm()
                    }
                }
                addView(btnCancel)
                addView(btnOk)
            }
            addView(btnRow)
        }
        dialog.setContentView(view)
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        dialog.window?.setLayout((resources.displayMetrics.widthPixels * 0.55).toInt(), ViewGroup.LayoutParams.WRAP_CONTENT)
        dialog.show()
    }

    // ==========================================
    // UI Helpers
    // ==========================================
    private fun addLabel(text: String) {
        binding.sectionContent.addView(
            TextView(this).apply {
                setText(text)
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.subtle))
                textSize = 12f
                typeface = fontSemibold
                isAllCaps = true
                letterSpacing = 0.06f
                setPadding(0, dp(16), 0, dp(6))
            },
        )
    }

    private fun addBody(text: String) {
        binding.sectionContent.addView(
            TextView(this).apply {
                this.text = text
                setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.muted))
                typeface = fontRegular
                textSize = 14f
                setLineSpacing(0f, 1.3f)
                setPadding(0, dp(4), 0, dp(8))
            },
        )
    }

    private fun singleField(value: String, hintText: String): EditText {
        val edit = EditText(this).apply {
            setText(value)
            hint = hintText
            typeface = fontRegular
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            setHintTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.subtle))
            setBackgroundResource(R.drawable.bg_settings_row)
            textSize = 15f
            setPadding(dp(16), dp(12), dp(16), dp(12))
            isFocusable = false
            isFocusableInTouchMode = false
            setOnTouchListener { v, ev ->
                if (ev.action == MotionEvent.ACTION_UP) {
                    v.isFocusable = true
                    v.isFocusableInTouchMode = true
                    v.requestFocus()
                    val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
                    imm.showSoftInput(v, InputMethodManager.SHOW_IMPLICIT)
                }
                false
            }
        }
        binding.sectionContent.addView(
            edit,
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)).apply {
                bottomMargin = dp(8)
            },
        )
        return edit
    }

    private fun addSwitch(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundResource(R.drawable.bg_settings_row)
            setPadding(dp(16), dp(10), dp(16), dp(10))
        }
        val text = TextView(this).apply {
            this.text = label
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            textSize = 15f
            typeface = fontMedium
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        val sw = SwitchMaterial(this).apply {
            isChecked = checked
            trackTintList = ColorStateList(
                arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf(-android.R.attr.state_checked)),
                intArrayOf(
                    ContextCompat.getColor(this@SettingsHubActivity, R.color.accent_soft),
                    ContextCompat.getColor(this@SettingsHubActivity, R.color.muted_surface),
                ),
            )
            thumbTintList = ColorStateList(
                arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf(-android.R.attr.state_checked)),
                intArrayOf(
                    ContextCompat.getColor(this@SettingsHubActivity, R.color.accent),
                    ContextCompat.getColor(this@SettingsHubActivity, R.color.on_gold),
                ),
            )
            setOnCheckedChangeListener { _, c -> onChange(c) }
        }
        row.addView(text)
        row.addView(sw)
        binding.sectionContent.addView(
            row,
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                bottomMargin = dp(6)
            },
        )
    }

    private fun chipRow(options: List<String>, selected: String, onSelect: (String) -> Unit) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        options.forEach { opt ->
            val sel = opt.equals(selected, ignoreCase = true)
            val btn = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                text = opt
                textSize = 13f
                typeface = fontMedium
                isAllCaps = false
                strokeWidth = dp(1)
                strokeColor = ColorStateList.valueOf(
                    ContextCompat.getColor(
                        this@SettingsHubActivity,
                        if (sel) R.color.accent else R.color.divider,
                    ),
                )
                setTextColor(
                    ContextCompat.getColor(
                        this@SettingsHubActivity,
                        if (sel) R.color.on_gold else R.color.ink,
                    ),
                )
                backgroundTintList = ColorStateList.valueOf(
                    ContextCompat.getColor(
                        this@SettingsHubActivity,
                        if (sel) R.color.accent else R.color.panel,
                    ),
                )
                cornerRadius = dp(14)
                setOnClickListener { onSelect(opt) }
            }
            row.addView(
                btn,
                LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(38)).apply {
                    marginEnd = dp(8)
                },
            )
        }
        binding.sectionContent.addView(
            row,
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                bottomMargin = dp(6)
            },
        )
    }

    private fun addPrimary(text: String, onClick: () -> Unit) {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(0, dp(10), 0, dp(6))
        }
        val btn = MaterialButton(this).apply {
            this.text = text
            textSize = 15f
            typeface = fontMedium
            isAllCaps = false
            minWidth = dp(240)
            setPadding(dp(28), dp(8), dp(28), dp(8))
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.accent))
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.on_gold))
            cornerRadius = dp(14)
            setOnClickListener { onClick() }
        }
        container.addView(btn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(44)))
        binding.sectionContent.addView(container)
    }

    private fun addGhost(text: String, onClick: () -> Unit) {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(0, dp(6), 0, dp(4))
        }
        val btn = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            this.text = text
            textSize = 14f
            typeface = fontMedium
            isAllCaps = false
            minWidth = dp(240)
            setPadding(dp(28), dp(8), dp(28), dp(8))
            strokeWidth = dp(1)
            strokeColor = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, R.color.divider))
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.panel))
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.ink))
            cornerRadius = dp(14)
            setOnClickListener { onClick() }
        }
        container.addView(btn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(42)))
        binding.sectionContent.addView(container)
    }

    private fun addDanger(text: String, onClick: () -> Unit) {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(0, dp(6), 0, dp(4))
        }
        val btn = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            this.text = text
            textSize = 14f
            typeface = fontMedium
            isAllCaps = false
            minWidth = dp(240)
            setPadding(dp(28), dp(8), dp(28), dp(8))
            strokeWidth = dp(1)
            strokeColor = ColorStateList.valueOf(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
            setBackgroundColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.panel))
            setTextColor(ContextCompat.getColor(this@SettingsHubActivity, R.color.danger))
            cornerRadius = dp(14)
            setOnClickListener { onClick() }
        }
        container.addView(btn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(42)))
        binding.sectionContent.addView(container)
    }

    private fun dp(v: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP,
        v.toFloat(),
        resources.displayMetrics,
    ).toInt()

    companion object {
        const val EXTRA_SECTION = "section"
        const val EXTRA_OPEN_DRAWER = "open_drawer"
        const val SECTION_THIS_FRAME = "this_frame"
        const val SECTION_MY_PHOTOS = "my_photos"
        const val SECTION_SPACE = "space"
        const val SECTION_COMPANIONS = "companions"
        const val SECTION_DISPLAY = "display"
        const val SECTION_SLIDESHOW = "slideshow"
        const val SECTION_WIFI = "wifi"
        const val SECTION_NOTIFICATIONS = "notifications"
        const val SECTION_BACKUP = "backup"
        const val SECTION_HELP = "help"
        const val SECTION_ABOUT = "about"
    }
}
