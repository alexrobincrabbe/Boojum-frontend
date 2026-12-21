#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

echo "Connected devices:"
adb devices

APK="$ROOT_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
if [ ! -f "$APK" ]; then
  echo "Debug APK not found. Run npm run android:debug first."
  exit 1
fi

if ! adb get-state >/dev/null 2>&1; then
  echo "No emulator or device is connected."
  exit 1
fi

adb install -r "$APK"
adb shell am start -n com.boojumgames.app/.MainActivity
echo "Launched Boojum on the connected device."
