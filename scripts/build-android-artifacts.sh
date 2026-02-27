#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:-apk}"
ANDROID_DIR="${ROOT_DIR}/android"
OUT_DIR="${ROOT_DIR}/downloads"
APP_GRADLE="${ANDROID_DIR}/app/build.gradle"

if [[ ! -d "${ANDROID_DIR}" ]]; then
  echo "Android project not found. Run: npm run mobile:android:add"
  exit 1
fi

if ! command -v java >/dev/null 2>&1; then
  echo "Java is missing. Install JDK 17+ first."
  exit 1
fi

if [[ -z "${ANDROID_HOME:-}" && -z "${ANDROID_SDK_ROOT:-}" ]]; then
  echo "Android SDK path missing. Set ANDROID_HOME or ANDROID_SDK_ROOT."
  exit 1
fi

mkdir -p "${OUT_DIR}"

extract_gradle_version_code() {
  if [[ ! -f "${APP_GRADLE}" ]]; then
    echo "1"
    return
  fi
  local line
  line="$(grep -E "^[[:space:]]*versionCode[[:space:]]+[0-9]+" "${APP_GRADLE}" | head -n 1 || true)"
  if [[ -z "${line}" ]]; then
    echo "1"
    return
  fi
  echo "${line}" | tr -cd '0-9'
}

extract_gradle_version_name() {
  if [[ ! -f "${APP_GRADLE}" ]]; then
    echo "1.0"
    return
  fi
  local line
  line="$(grep -E "^[[:space:]]*versionName[[:space:]]+\".+\"" "${APP_GRADLE}" | head -n 1 || true)"
  if [[ -z "${line}" ]]; then
    echo "1.0"
    return
  fi
  echo "${line}" | sed -E 's/.*versionName[[:space:]]+"([^"]+)".*/\1/'
}

write_update_manifest() {
  local apk_path="${OUT_DIR}/crashlift-latest.apk"
  if [[ ! -f "${apk_path}" ]]; then
    echo "Skipping app-update.json generation (APK not found at ${apk_path})"
    return
  fi

  local version_code
  local version_name
  local apk_size
  local released_at
  local force_update
  local min_required_code
  local notes
  version_code="$(extract_gradle_version_code)"
  version_name="$(extract_gradle_version_name)"
  apk_size="$(stat -c%s "${apk_path}")"
  released_at="$(date +%s)000"
  force_update="false"
  if [[ "${APP_UPDATE_FORCE:-0}" == "1" || "${APP_UPDATE_FORCE:-false}" == "true" ]]; then
    force_update="true"
  fi
  min_required_code="${APP_UPDATE_MIN_REQUIRED_VERSION_CODE:-${version_code}}"
  notes="${APP_UPDATE_NOTES:-Stability fixes, sync improvements, and UI polish.}"

  cat > "${OUT_DIR}/app-update.json" <<EOF
{
  "versionCode": ${version_code},
  "versionName": "${version_name}",
  "apkUrl": "/downloads/crashlift-latest.apk",
  "apkSizeBytes": ${apk_size},
  "notes": "${notes}",
  "forceUpdate": ${force_update},
  "minRequiredVersionCode": ${min_required_code},
  "releasedAt": ${released_at}
}
EOF
  echo "Wrote update metadata: ${OUT_DIR}/app-update.json"
}

cd "${ROOT_DIR}"
npm run mobile:sync

cd "${ANDROID_DIR}"

if [[ "${MODE}" == "aab" ]]; then
  ./gradlew bundleRelease
  AAB_PATH="${ANDROID_DIR}/app/build/outputs/bundle/release/app-release.aab"
  cp -f "${AAB_PATH}" "${OUT_DIR}/crashlift-release.aab"
  write_update_manifest
  echo "Built AAB: ${OUT_DIR}/crashlift-release.aab"
  exit 0
fi

./gradlew assembleDebug
APK_PATH="${ANDROID_DIR}/app/build/outputs/apk/debug/app-debug.apk"
cp -f "${APK_PATH}" "${OUT_DIR}/crashlift-latest.apk"
write_update_manifest
echo "Built APK: ${OUT_DIR}/crashlift-latest.apk"
