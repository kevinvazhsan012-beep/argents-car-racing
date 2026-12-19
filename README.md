# ARGENT'S CAR RACING  (Android, offline, 3D)

Offline 3D racing game: Career (5 races), Garage (3 cars, 4 upgrades x 5 levels, paint),
and a full Graphics menu. Runs in a native Android shell (Capacitor + WebView / WebGL).
No server, no account, no internet needed. Progress is saved on the phone.

STATUS: The game logic was tested headlessly (race flow, AI, laps, rewards, unlocks, upgrades, presets).
It has NOT been compiled into an APK or run on a physical phone by me - no Android SDK was available.
Build it with the steps below, then check FPS on your device (Settings > Show FPS).

## Requirements (one time)
* Node.js 22+            https://nodejs.org
* JDK 21                 (bundled with Android Studio)
* Android Studio (current stable) with Android SDK Platform 36 and Build-Tools installed

## Build the APK
```
cd argents-car-racing
npm install
npx cap sync android
```
### Option A - Android Studio (easiest)
1. `npx cap open android`  (or File > Open > the `android` folder). Let Gradle sync finish.
2. Plug in the phone (Developer options > USB debugging) and press Run, or
   Build > Build Bundle(s) / APK(s) > Build APK(s).
3. APK: `android/app/build/outputs/apk/debug/app-debug.apk`  - copy to the phone and install
   (allow "install unknown apps").

### Option B - command line
```
export ANDROID_HOME=$HOME/Android/Sdk      # your SDK path
npm run apk                                # = cap sync + gradlew assembleDebug
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Signed release APK / Play Store bundle
```
keytool -genkey -v -keystore argent.jks -keyalg RSA -keysize 2048 -validity 10000 -alias argent
```
Android Studio: Build > Generate Signed Bundle / APK, choose the keystore. Keep the keystore safe.

## Controls
Touch: left/right arrows steer, GAS, BRAKE (hold at standstill to reverse), NITRO, DRIFT (handbrake). CAM switches
chase / first-person cockpit (steering wheel + moving hands). Keyboard (for testing in a browser): arrows/WASD,
Space drift, Shift nitro, C camera, Esc pause.

## Graphics menu (Lobby > Settings)
Presets: LOW / BALANCED / ULTRA. Any change shows CUSTOM.
* Shadows (GPU cost high)      * Reflections - real-time cube map on your car (high)
* Particles (low)              * HDR - filmic tone-mapping (low)
* Motion blur - speed blur (medium)
* Render resolution 50-100% (biggest effect on FPS)
* Dynamic resolution - lowers resolution automatically when below ~50 FPS, restores when there is headroom
* Show FPS overlay
First launch picks LOW automatically on phones with <=4 CPU cores or <=3 GB RAM.
Memory notes: shared geometry, instanced scenery/barriers, a single-draw-call particle system, 128px reflection map,
track meshes are disposed after every race, pixel ratio capped at 2.

## Project layout
```
www/index.html, www/game.js, www/three.min.js   the whole game (three.js r149 bundled, works offline)
capacitor.config.json                            app id com.argent.carracing, name
android/                                         Android Studio project (landscape, fullscreen, keep-screen-on,
                                                 custom icon + splash; MainActivity.java)
test.js                                          headless logic test:  npm test
```
After editing anything in `www/` run `npx cap sync android` and rebuild.

## Known limits (honest list)
* Cars and tracks are generated low-poly shapes, not artist-made models; tracks are flat (no hills/tunnels).
* 5 career tracks (procedurally generated loops with 5 themes), 3 cars, 3 AI opponents.
* No online multiplayer, no in-app purchases.
* "HDR" = filmic tone-mapping (WebView has no true HDR output). Frame rate depends on the phone's WebView/GPU;
  60 FPS on mid-range is the target via the presets + dynamic resolution but must be verified on your device.
