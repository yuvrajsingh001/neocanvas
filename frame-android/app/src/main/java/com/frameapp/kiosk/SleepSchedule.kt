package com.frameapp.kiosk

import java.util.Calendar

object SleepSchedule {
    /**
     * User woke the wall during the sleep window. Cleared after idle timeout
     * (re-sleep) or when the sleep window ends (fully awake for the day).
     */
    @Volatile
    private var temporarilyAwake = false

    fun shouldSleepNow(): Boolean {
        if (!Prefs.sleepEnabled()) {
            temporarilyAwake = false
            return false
        }
        if (!inSleepWindow()) {
            temporarilyAwake = false
            return false
        }
        return !temporarilyAwake
    }

    /** Still inside the overnight sleep hours (ignores temporary wake). */
    fun inSleepWindow(): Boolean {
        if (!Prefs.sleepEnabled()) return false
        val start = Prefs.sleepStartHour()
        if (start < 0) return false
        val wake = Prefs.wakeHour()
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return if (start == wake) {
            false
        } else if (start < wake) {
            hour in start until wake
        } else {
            hour >= start || hour < wake
        }
    }

    fun wakeFromUser() {
        temporarilyAwake = true
    }

    /** Idle expired — allow sleep again while still in the window. */
    fun allowSleepAgain() {
        temporarilyAwake = false
    }
}
