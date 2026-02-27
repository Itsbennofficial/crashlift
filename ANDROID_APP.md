# CrashLift Android App

This project now includes a full Android app wrapper using Capacitor in `android/`.

## One-time setup

1. Install JDK 17+.
2. Install Android Studio (SDK + build-tools).
3. Export SDK path:

```bash
export ANDROID_SDK_ROOT="$HOME/Android/Sdk"
```

## Commands

```bash
npm run mobile:prepare
npm run mobile:sync
npm run mobile:open
```

## Build manual-install APK

```bash
npm run mobile:build:apk
```

Output:

- `downloads/crashlift-latest.apk`

The website will expose this file at:

- `/downloads/crashlift-latest.apk`

## Build Play Store AAB

```bash
npm run mobile:build:aab
```

Output:

- `downloads/crashlift-release.aab`

For Play Store upload, use a signed release key in Android Studio (Build > Generate Signed Bundle / APK).
