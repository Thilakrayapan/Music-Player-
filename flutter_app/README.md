# Cadence — Simple Flutter + Firebase Music Player

This `flutter_app/` folder is a **pure Flutter + Firebase project** (zero TypeScript, zero React, zero Node.js). Submit **only this `flutter_app/` folder** to your evaluator.

## Folder Structure

- `lib/main.dart` — App entry point and light theme
- `lib/models/song.dart` — Simple `Song` class and starter songs
- `lib/services/firebase_service.dart` — Local fallback + Firestore sync
- `lib/screens/home_screen.dart` — Search, filter, song list, mini-player
- `lib/screens/player_screen.dart` — Seek slider, shuffle, repeat, favorites
- `firestore.rules` — Spark free-plan security rules
- `pubspec.yaml` — Only required Flutter & Firebase packages

## 1. Run Locally (Beginner Steps)

```bash
cd flutter_app
flutter create . --project-name cadence_player
```

Add MP3 files inside `assets/audio/` matching `lib/models/song.dart` (or replace those paths with direct `https://...` MP3 URLs), then run:

```bash
flutter pub get
flutter run
```

## 2. Connect Firebase (Free Spark Plan)

1. Install Firebase tools:
   ```bash
   npm install -g firebase-tools
   firebase login
   dart pub global activate flutterfire_cli
   ```
2. Create a Firebase project on the **Spark (Free)** plan. Enable **Cloud Firestore** (and **Google Sign-In** if adding user login). Skip Cloud Storage to stay free.
3. Link the app:
   ```bash
   flutterfire configure
   firebase deploy --only firestore:rules
   ```
4. Follow the 4 numbered comments in `lib/main.dart` to turn on Firebase.
5. On Android, set `minSdk = 23` inside `android/app/build.gradle` (or `build.gradle.kts`).
