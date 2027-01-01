# T-ANIME native Android

This is a separate, from-scratch Android application written in Java with Android platform APIs. It does **not** use Next.js, React, Capacitor, a WebView, or an npm build step.

## Included screens

- Latest movies and movie-series/cartoon categories.
- Keyword search through the Nguồn C API.
- Movie details and episode selection.
- Native `VideoView` playback for direct HTTPS HLS/MP4 URLs; embed links open in an external app/browser.

## Build

Use JDK 21 and Android SDK 36:

```bash
cd native-android
./gradlew clean assembleDebug
```

The debug APK is generated at `app/build/outputs/apk/debug/app-debug.apk`.

GitHub Actions workflow `.github/workflows/build-native-apk.yml` performs the same build without installing Node.js or running `npm`. Its artifact contains `t-anime-native.apk` and `SHA256SUMS.txt`.

## Limits

Direct HLS support depends on the Android device and its media codecs. If playback fails, use the external-player button. The existing Next.js web application and the legacy Capacitor project are intentionally left untouched; this workflow builds only `native-android/`.
