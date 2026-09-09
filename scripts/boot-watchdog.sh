#!/system/bin/sh
# Bind branded bootanim, mute OEM stock, then land on stock Launcher2 as HOME.
# Prefer Launcher2 over neoCanvas so the frame boots to a normal launcher.

/system/bin/mount -o bind /data/local/bootanimation.zip /system/media/bootanimation.zip 2>/dev/null
setprop persist.sys.nobootanimation 0
setprop debug.sf.nobootanimation 0

OEM=net.frameo.frame
pm disable $OEM/.core.BootCompleteReceiver >/dev/null 2>&1
pm disable $OEM/com.instacart.library.truetime.BootCompletedBroadcastReceiver >/dev/null 2>&1
pm disable com.along.factorytest >/dev/null 2>&1
pm hide $OEM >/dev/null 2>&1
pm disable-user --user 0 $OEM >/dev/null 2>&1

pm enable com.android.launcher >/dev/null 2>&1
pm enable com.android.launcher/com.android.launcher2.Launcher >/dev/null 2>&1

settings put secure lockscreen.disabled 1 2>/dev/null

# Poll until ActivityManager can start Launcher2.
i=0
while [ $i -lt 125 ]; do
  if pm path com.android.launcher >/dev/null 2>&1; then
    am start -n com.android.launcher/com.android.launcher2.Launcher \
      -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null
    if [ "$(getprop init.svc.bootanim)" = "running" ]; then
      setprop service.bootanim.exit 1
      setprop ctl.stop bootanim
    fi
    exit 0
  fi
  sleep 0.2
  i=$((i + 1))
done
