package com.frameapp.kiosk

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.wifi.ScanResult
import android.net.wifi.WifiConfiguration
import android.net.wifi.WifiInfo
import android.net.wifi.WifiManager
import android.text.format.Formatter
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.NetworkInterface
import java.util.Collections

object WifiHelper {
    private const val TAG = "WifiHelper"

    data class WifiNetwork(
        val ssid: String,
        val bssid: String,
        val level: Int, // 0 to 4
        val rssi: Int,
        val isSecure: Boolean,
        val securityType: String,
        val isConnected: Boolean,
    )

    fun getWifiManager(context: Context): WifiManager {
        return context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    }

    fun isWifiEnabled(context: Context): Boolean {
        return try {
            getWifiManager(context).isWifiEnabled
        } catch (_: Exception) {
            false
        }
    }

    fun setWifiEnabled(context: Context, enabled: Boolean) {
        try {
            getWifiManager(context).isWifiEnabled = enabled
        } catch (_: Exception) {
            val cmd = if (enabled) "svc wifi enable" else "svc wifi disable"
            Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "sh", "-c", cmd))
        }
    }

    fun getConnectedSsid(context: Context): String? {
        val wm = getWifiManager(context)
        if (!wm.isWifiEnabled) return null
        val info: WifiInfo? = wm.connectionInfo
        if (info != null && info.networkId != -1) {
            val ssid = info.ssid?.trim('\"') ?: return null
            if (ssid.isNotEmpty() && ssid != "<unknown ssid>") {
                return ssid
            }
        }
        // Root fallback to check wpa_cli status
        return runCatching {
            val p = Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "wpa_cli", "-i", "wlan0", "status"))
            val reader = BufferedReader(InputStreamReader(p.inputStream))
            var line: String?
            var foundSsid: String? = null
            while (reader.readLine().also { line = it } != null) {
                if (line!!.startsWith("ssid=")) {
                    foundSsid = line!!.substringAfter("ssid=").trim()
                    break
                }
            }
            reader.close()
            p.waitFor()
            foundSsid
        }.getOrNull()
    }

    fun getIpAddress(context: Context): String {
        return try {
            val wm = getWifiManager(context)
            val ipInt = wm.connectionInfo?.ipAddress ?: 0
            if (ipInt != 0) {
                Formatter.formatIpAddress(ipInt)
            } else {
                getIpFromInterfaces()
            }
        } catch (_: Exception) {
            getIpFromInterfaces()
        }
    }

    private fun getIpFromInterfaces(): String {
        return try {
            val interfaces = Collections.list(NetworkInterface.getNetworkInterfaces())
            for (intf in interfaces) {
                val addrs = Collections.list(intf.inetAddresses)
                for (addr in addrs) {
                    if (!addr.isLoopbackAddress) {
                        val host = addr.hostAddress ?: continue
                        if (host.indexOf(':') < 0) { // IPv4
                            return host
                        }
                    }
                }
            }
            "127.0.0.1"
        } catch (_: Exception) {
            "Not connected"
        }
    }

    fun getMacAddress(context: Context): String {
        return try {
            val interfaces = Collections.list(NetworkInterface.getNetworkInterfaces())
            for (intf in interfaces) {
                if (intf.name.equals("wlan0", ignoreCase = true)) {
                    val mac = intf.hardwareAddress ?: continue
                    val buf = StringBuilder()
                    for (b in mac) {
                        buf.append(String.format("%02X:", b))
                    }
                    if (buf.isNotEmpty()) {
                        buf.deleteCharAt(buf.length - 1)
                    }
                    return buf.toString()
                }
            }
            getWifiManager(context).connectionInfo?.macAddress ?: "Unknown"
        } catch (_: Exception) {
            "Unknown"
        }
    }

    fun getLinkSpeed(context: Context): String {
        val info = getWifiManager(context).connectionInfo ?: return "N/A"
        return if (info.linkSpeed > 0) "${info.linkSpeed} Mbps" else "N/A"
    }

    fun scan(context: Context, onResults: (List<WifiNetwork>) -> Unit): BroadcastReceiver? {
        val wm = getWifiManager(context)
        if (!wm.isWifiEnabled) {
            onResults(emptyList())
            return null
        }

        val connectedSsid = getConnectedSsid(context)

        fun parseStandardResults(scanResults: List<ScanResult>?): List<WifiNetwork> {
            if (scanResults == null) return emptyList()
            val grouped = mutableMapOf<String, ScanResult>()
            for (sr in scanResults) {
                val ssid = sr.SSID ?: continue
                if (ssid.trim().isEmpty()) continue
                val existing = grouped[ssid]
                if (existing == null || sr.level > existing.level) {
                    grouped[ssid] = sr
                }
            }

            return grouped.values.map { sr ->
                val cap = sr.capabilities ?: ""
                val isSecure = cap.contains("WPA") || cap.contains("WEP") || cap.contains("PSK") || cap.contains("EAP")
                val secType = when {
                    cap.contains("WPA2") -> "WPA2"
                    cap.contains("WPA") -> "WPA"
                    cap.contains("WEP") -> "WEP"
                    cap.contains("EAP") -> "802.1x"
                    else -> "Open"
                }
                val level = WifiManager.calculateSignalLevel(sr.level, 5).coerceIn(0, 4)
                val isConnected = connectedSsid != null && (connectedSsid == sr.SSID || connectedSsid == "\"${sr.SSID}\"")
                WifiNetwork(
                    ssid = sr.SSID,
                    bssid = sr.BSSID ?: "",
                    level = level,
                    rssi = sr.level,
                    isSecure = isSecure,
                    securityType = secType,
                    isConnected = isConnected,
                )
            }.sortedWith(compareByDescending<WifiNetwork> { it.isConnected }.thenByDescending { it.rssi })
        }

        // Return current cache immediately if non-empty
        val cached = parseStandardResults(wm.scanResults)
        if (cached.isNotEmpty()) {
            onResults(cached)
        } else {
            // Trigger background root scan fallback
            triggerRootScan(connectedSsid, onResults)
        }

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(c: Context?, intent: Intent?) {
                val results = parseStandardResults(wm.scanResults)
                if (results.isNotEmpty()) {
                    onResults(results)
                } else {
                    triggerRootScan(connectedSsid, onResults)
                }
            }
        }

        try {
            context.registerReceiver(receiver, IntentFilter(WifiManager.SCAN_RESULTS_AVAILABLE_ACTION))
        } catch (_: Exception) {}

        wm.startScan()
        triggerRootScan(connectedSsid, onResults)
        return receiver
    }

    private fun triggerRootScan(connectedSsid: String?, onResults: (List<WifiNetwork>) -> Unit) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                // Trigger hardware scan via wpa_cli
                Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "wpa_cli", "-i", "wlan0", "scan")).waitFor()
                kotlinx.coroutines.delay(1200)

                val p = Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "wpa_cli", "-i", "wlan0", "scan_results"))
                val reader = BufferedReader(InputStreamReader(p.inputStream))
                val networks = mutableListOf<WifiNetwork>()
                val seenSsids = mutableSetOf<String>()

                var line: String?
                var lineCount = 0
                while (reader.readLine().also { line = it } != null) {
                    lineCount++
                    if (lineCount <= 1) continue // Skip header: bssid / frequency / signal level / flags / ssid
                    val parts = line!!.split("\t")
                    if (parts.size >= 5) {
                        val bssid = parts[0].trim()
                        val rssi = parts[2].trim().toIntOrNull() ?: -70
                        val flags = parts[3].trim()
                        val ssid = parts.subList(4, parts.size).joinToString("\t").trim()

                        if (ssid.isNotBlank() && seenSsids.add(ssid)) {
                            val isSecure = flags.contains("WPA") || flags.contains("WEP") || flags.contains("PSK")
                            val secType = when {
                                flags.contains("WPA2") -> "WPA2"
                                flags.contains("WPA") -> "WPA"
                                flags.contains("WEP") -> "WEP"
                                else -> "Open"
                            }
                            val level = when {
                                rssi >= -55 -> 4
                                rssi >= -65 -> 3
                                rssi >= -75 -> 2
                                rssi >= -85 -> 1
                                else -> 0
                            }
                            val isConnected = connectedSsid != null && (connectedSsid == ssid || connectedSsid == "\"$ssid\"")
                            networks.add(
                                WifiNetwork(
                                    ssid = ssid,
                                    bssid = bssid,
                                    level = level,
                                    rssi = rssi,
                                    isSecure = isSecure,
                                    securityType = secType,
                                    isConnected = isConnected,
                                ),
                            )
                        }
                    }
                }
                reader.close()
                p.waitFor()

                if (networks.isNotEmpty()) {
                    val sorted = networks.sortedWith(compareByDescending<WifiNetwork> { it.isConnected }.thenByDescending { it.rssi })
                    withContext(Dispatchers.Main) {
                        onResults(sorted)
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "Root scan error: ${e.message}")
            }
        }
    }

    fun connect(context: Context, ssid: String, password: String?, isWep: Boolean = false): Boolean {
        val wm = getWifiManager(context)
        if (!wm.isWifiEnabled) {
            setWifiEnabled(context, true)
        }

        val config = WifiConfiguration().apply {
            SSID = "\"$ssid\""
            status = WifiConfiguration.Status.ENABLED
            priority = 40
        }

        if (password.isNullOrEmpty()) {
            config.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.NONE)
            config.allowedProtocols.set(WifiConfiguration.Protocol.RSN)
            config.allowedProtocols.set(WifiConfiguration.Protocol.WPA)
            config.allowedAuthAlgorithms.clear()
            config.allowedPairwiseCiphers.set(WifiConfiguration.PairwiseCipher.CCMP)
            config.allowedPairwiseCiphers.set(WifiConfiguration.PairwiseCipher.TKIP)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.WEP40)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.WEP104)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.CCMP)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.TKIP)
        } else if (isWep) {
            config.wepKeys[0] = "\"$password\""
            config.wepTxKeyIndex = 0
            config.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.NONE)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.WEP40)
        } else {
            // WPA / WPA2-PSK
            config.preSharedKey = "\"$password\""
            config.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.WPA_PSK)
            config.allowedProtocols.set(WifiConfiguration.Protocol.RSN)
            config.allowedProtocols.set(WifiConfiguration.Protocol.WPA)
            config.allowedPairwiseCiphers.set(WifiConfiguration.PairwiseCipher.CCMP)
            config.allowedPairwiseCiphers.set(WifiConfiguration.PairwiseCipher.TKIP)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.CCMP)
            config.allowedGroupCiphers.set(WifiConfiguration.GroupCipher.TKIP)
        }

        // Remove existing config for this SSID if present
        val existingConfigs = wm.configuredNetworks
        if (existingConfigs != null) {
            for (c in existingConfigs) {
                if (c.SSID != null && c.SSID == "\"$ssid\"") {
                    wm.removeNetwork(c.networkId)
                    break
                }
            }
        }

        val netId = wm.addNetwork(config)
        if (netId == -1) {
            return false
        }

        wm.disconnect()
        val enabled = wm.enableNetwork(netId, true)
        wm.reconnect()
        wm.saveConfiguration()
        return enabled
    }

    fun forget(context: Context, ssid: String): Boolean {
        val wm = getWifiManager(context)
        val configs = wm.configuredNetworks ?: return false
        for (c in configs) {
            if (c.SSID != null && (c.SSID == "\"$ssid\"" || c.SSID == ssid)) {
                val removed = wm.removeNetwork(c.networkId)
                wm.saveConfiguration()
                return removed
            }
        }
        return false
    }

    fun disconnect(context: Context): Boolean {
        return getWifiManager(context).disconnect()
    }
}
