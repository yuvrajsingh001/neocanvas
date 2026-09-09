#!/system/bin/sh
# After sys.boot_completed: keep OEM stock app muted; keep Launcher2 as HOME.

OEM=net.frameo.frame
pm disable $OEM/.core.BootCompleteReceiver >/dev/null 2>&1
pm disable $OEM/com.instacart.library.truetime.BootCompletedBroadcastReceiver >/dev/null 2>&1
pm disable $OEM/.ui.activities.AWaitForDeferredInitCompleted >/dev/null 2>&1
pm disable com.along.factorytest >/dev/null 2>&1
pm hide $OEM >/dev/null 2>&1
pm disable-user --user 0 $OEM >/dev/null 2>&1

pm enable com.android.launcher >/dev/null 2>&1
pm enable com.android.launcher/com.android.launcher2.Launcher >/dev/null 2>&1

settings put secure lockscreen.disabled 1 2>/dev/null

# Preferred HOME is stock Launcher2 (neoCanvas stays launchable from the app drawer).
am start -n com.android.launcher/com.android.launcher2.Launcher \
  -a android.intent.action.MAIN -c android.intent.category.HOME 1>/dev/null 2>&1
