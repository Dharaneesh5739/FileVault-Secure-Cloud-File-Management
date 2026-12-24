# Peopleboard

An employee management app for Flutter on Android, Windows, and web.
View the team dashboard, search and filter the employee directory, add and edit
employee profiles, and manage preferences. Employee records are held in local
application state for the current session.

Demo account: `alex@northstar.com` / `people123`.

## Run

From this directory:

```powershell
flutter pub get
flutter test
flutter run -d windows
```

For a browser preview:

```powershell
flutter run -d chrome
```

For Android, connect a device with USB debugging enabled or start an Android
emulator, then run:

```powershell
flutter devices
flutter run -d <android-device-id>
```

## Platform setup

- **Windows:** Install Visual Studio with the **Desktop development with C++**
  workload.
- **Android:** Install Android Studio and its Android SDK components, then
  accept the SDK licenses with `flutter doctor --android-licenses`.
