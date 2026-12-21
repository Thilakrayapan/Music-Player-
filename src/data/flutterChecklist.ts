import { ChecklistSection, TroubleshootingItem } from '../types/music';

export const SPARK_PLAN_LIMITS = [
  {
    service: 'Authentication (Google / Email)',
    tier: 'Free on Spark',
    allowance: '50,000 MAUs / month',
    notes: 'Phone / SMS sign-in requires Blaze billing.',
  },
  {
    service: 'Cloud Firestore (Standard)',
    tier: 'Free on Spark',
    allowance: '50k reads · 20k writes / day',
    notes: '1 GiB total storage & 10 GiB/month egress.',
  },
  {
    service: 'Cloud Storage for Firebase',
    tier: 'Requires Blaze',
    allowance: 'Not included on Spark',
    notes: 'Keep audio bundled locally or via HTTPS URLs.',
  },
  {
    service: 'Cloud Functions',
    tier: 'Requires Blaze',
    allowance: 'Not included on Spark',
    notes: 'Unnecessary for a clean client-side player.',
  },
];

export const FLUTTER_CHECKLIST_SECTIONS: ChecklistSection[] = [
  {
    id: 'prerequisites',
    stepNumber: '01',
    title: 'Verify local prerequisites',
    description:
      'Make sure Flutter, your target emulator/device, and the Firebase CLI tools are properly installed before creating the project.',
    items: [
      {
        id: 'pre-flutter-doctor',
        title: 'Run flutter doctor and resolve red errors',
        summary: 'Confirm Flutter SDK >= 3.22, Android Studio or Xcode, and a connected device or emulator.',
        command: 'flutter doctor -v',
      },
      {
        id: 'pre-firebase-cli',
        title: 'Install and sign in to Firebase CLI',
        summary: 'Requires Node.js LTS. This lets you configure Firebase from your terminal without manual plist/json copy errors.',
        command: 'npm install -g firebase-tools && firebase login',
      },
      {
        id: 'pre-flutterfire-cli',
        title: 'Activate FlutterFire CLI',
        summary: 'Generates lib/firebase_options.dart automatically for Android, iOS, macOS, and Web.',
        command: 'dart pub global activate flutterfire_cli',
      },
    ],
  },
  {
    id: 'project-setup',
    stepNumber: '02',
    title: 'Create Flutter app & install free-tier packages',
    description:
      'Use lean, actively maintained packages tailored for clean audio playback and Firebase Spark metadata sync.',
    items: [
      {
        id: 'proj-create',
        title: 'Scaffold a clean Flutter project',
        summary: 'Keep the package name lowercase with underscores so Android and iOS bundle IDs stay valid.',
        command: 'flutter create cadence_player && cd cadence_player',
      },
      {
        id: 'proj-pubspec',
        title: 'Add audio, state management, and Firebase dependencies',
        summary: 'No firebase_storage package is installed so the app remains strictly $0/month on the Spark plan.',
        command:
          'flutter pub add just_audio audio_session flutter_riverpod firebase_core firebase_auth cloud_firestore google_sign_in',
        codeBlock: {
          label: 'pubspec.yaml (core dependencies)',
          language: 'yaml',
          code: `dependencies:
  flutter:
    sdk: flutter
  just_audio: ^0.9.42
  audio_session: ^0.1.21
  flutter_riverpod: ^2.6.1
  firebase_core: ^3.8.1
  firebase_auth: ^5.3.4
  cloud_firestore: ^5.6.0
  google_sign_in: ^6.2.2

flutter:
  uses-material-design: true
  assets:
    - assets/audio/
    - assets/covers/`,
        },
      },
    ],
  },
  {
    id: 'firebase-spark',
    stepNumber: '03',
    title: 'Configure Firebase on the Spark (Free) plan',
    description:
      'Stay permanently free by using Auth + Firestore solely for metadata, favorites, and user preferences.',
    items: [
      {
        id: 'fb-create-project',
        title: 'Create a Firebase project & stay on Spark plan',
        summary: 'In the Firebase Console, create a project and leave billing disabled (Spark free tier). Do not enable Storage or Functions.',
      },
      {
        id: 'fb-enable-auth-firestore',
        title: 'Enable Google Sign-In & Cloud Firestore',
        summary: 'Under Authentication -> Sign-in method, enable Google. Under Firestore Database, create a database in production mode (nearest region).',
      },
      {
        id: 'fb-configure',
        title: 'Link your Flutter app using FlutterFire',
        summary: 'Run this from inside cadence_player/. Select Android, iOS, and/or Web when prompted.',
        command: 'flutterfire configure',
      },
    ],
  },
  {
    id: 'architecture',
    stepNumber: '04',
    title: 'Apply Clean Architecture (Repository Pattern)',
    description:
      'Mirror the exact separation used in this prototype: keep UI unaware of whether tracks come from local assets or Firestore.',
    items: [
      {
        id: 'arch-repo',
        title: 'Define the MusicRepository interface',
        summary: 'Swap LocalMusicRepository for FirestoreMusicRepository with a single Riverpod provider override.',
        codeBlock: {
          label: 'lib/repositories/music_repository.dart',
          language: 'dart',
          code: `import 'package:cloud_firestore/cloud_firestore.dart';

class Track {
  final String id;
  final String title;
  final String artist;
  final String album;
  final String genre;
  final int durationSeconds;
  final String audioSource; // asset path or HTTPS stream URL

  const Track({
    required this.id,
    required this.title,
    required this.artist,
    required this.album,
    required this.genre,
    required this.durationSeconds,
    required this.audioSource,
  });

  factory Track.fromMap(String id, Map<String, dynamic> map) => Track(
        id: id,
        title: (map['title'] as String?) ?? 'Untitled',
        artist: (map['artist'] as String?) ?? 'Unknown Artist',
        album: (map['album'] as String?) ?? 'Single',
        genre: (map['genre'] as String?) ?? 'General',
        durationSeconds: (map['durationSeconds'] as num?)?.toInt() ?? 0,
        audioSource: (map['audioSource'] as String?) ?? '',
      );
}

abstract class MusicRepository {
  Future<List<Track>> fetchTracks();
  Future<void> toggleFavorite(String uid, String trackId, bool liked);
}

class FirestoreMusicRepository implements MusicRepository {
  final FirebaseFirestore _db;
  FirestoreMusicRepository(this._db);

  @override
  Future<List<Track>> fetchTracks() async {
    final snap = await _db.collection('tracks').limit(50).get();
    return snap.docs.map((d) => Track.fromMap(d.id, d.data())).toList();
  }

  @override
  Future<void> toggleFavorite(String uid, String trackId, bool liked) {
    final ref = _db.collection('users').doc(uid).collection('favorites').doc(trackId);
    return liked ? ref.set({'savedAt': FieldValue.serverTimestamp()}) : ref.delete();
  }
}`,
        },
      },
      {
        id: 'arch-player',
        title: 'Wire just_audio with seek, shuffle, and repeat',
        summary: 'Keep playback state centralized in a single controller so mini-player and Now Playing stay perfectly synchronized.',
        codeBlock: {
          label: 'lib/controllers/player_controller.dart',
          language: 'dart',
          code: `import 'package:just_audio/just_audio.dart';

class PlayerController {
  final AudioPlayer player = AudioPlayer();

  Future<void> loadQueue(List<String> urls, {int initialIndex = 0}) async {
    final playlist = ConcatenatingAudioSource(
      children: urls.map((u) {
        return u.startsWith('assets/')
            ? AudioSource.asset(u)
            : AudioSource.uri(Uri.parse(u));
      }).toList(),
    );
    await player.setAudioSource(playlist, initialIndex: initialIndex);
    await player.play();
  }

  Future<void> toggleShuffle(bool enable) async {
    if (enable) await player.shuffle();
    await player.setShuffleModeEnabled(enable);
  }

  Future<void> cycleRepeat(LoopMode current) {
    final next = switch (current) {
      LoopMode.off => LoopMode.all,
      LoopMode.all => LoopMode.one,
      LoopMode.one => LoopMode.off,
    };
    return player.setLoopMode(next);
  }

  void dispose() => player.dispose();
}`,
        },
      },
      {
        id: 'arch-rules',
        title: 'Deploy locked-down Firestore security rules',
        summary: 'Users can read the curated catalog and write only their own favorites document—protecting your free-tier quota.',
        command: 'firebase deploy --only firestore:rules',
        codeBlock: {
          label: 'firestore.rules (Spark plan safe)',
          language: 'javascript',
          code: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /tracks/{trackId} {
      allow read: if true;
      allow write: if false; // Curated catalog via Console
    }
    match /users/{userId}/favorites/{trackId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`,
        },
      },
    ],
  },
  {
    id: 'local-run',
    stepNumber: '05',
    title: 'Platform tweaks & run locally',
    description:
      'Apply the two small native edits required by Firebase Auth and just_audio, then launch the app cleanly.',
    items: [
      {
        id: 'run-android',
        title: 'Set Android minSdk to 23 & INTERNET permission',
        summary: 'In android/app/build.gradle(.kts) change minSdk = 23. Ensure android.permission.INTERNET exists in AndroidManifest.xml.',
      },
      {
        id: 'run-ios',
        title: 'Update iOS pods (macOS only)',
        summary: 'Ensure platform :ios, "13.0" or newer in ios/Podfile, then refresh pods before building.',
        command: 'cd ios && pod install --repo-update && cd ..',
      },
      {
        id: 'run-launch',
        title: 'Install packages and launch locally',
        summary: 'Verify zero analyzer warnings, then run on your connected simulator or Chrome.',
        command: 'flutter pub get && flutter analyze && flutter run',
      },
    ],
  },
];

export const TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    id: 'fix-minsdk',
    symptom: 'Android build fails: minSdkVersion cannot be smaller than 23',
    cause: 'Recent firebase_auth and firebase_core plugins require Android API level 23+.',
    fix: 'Open android/app/build.gradle (or build.gradle.kts) and set minSdk = 23 inside defaultConfig, then rebuild.',
    command: 'flutter clean && flutter pub get && flutter run',
  },
  {
    id: 'fix-flutterfire-path',
    symptom: 'flutterfire: command not found',
    cause: 'Dart global executables directory is not yet exported in your shell PATH.',
    fix: 'Add your Pub cache bin folder (~/.pub-cache/bin on macOS/Linux, or %LOCALAPPDATA%\\Pub\\Cache\\bin on Windows) to PATH and restart your terminal.',
    command: 'export PATH="$PATH":"$HOME/.pub-cache/bin"',
  },
  {
    id: 'fix-sha1',
    symptom: 'Google Sign-In throws ApiException: 10 on Android',
    cause: 'Your debug SHA-1 fingerprint has not been registered inside the Firebase Console.',
    fix: 'Generate your debug SHA-1 and paste it into Project Settings -> Your Android App -> Add fingerprint, then re-run flutterfire configure.',
    command: 'cd android && ./gradlew signingReport',
  },
  {
    id: 'fix-storage-blaze',
    symptom: 'Console asks to upgrade to Blaze plan for Storage',
    cause: 'New Cloud Storage buckets in Firebase require a linked billing account.',
    fix: 'Skip Cloud Storage entirely for prototyping. Bundle short tracks in assets/audio/ or stream from reliable HTTPS audio links while storing only metadata in Firestore.',
  },
  {
    id: 'fix-audio-error',
    symptom: 'just_audio fails to play a custom stream URL',
    cause: 'HTTP (non-HTTPS) cleartext traffic is blocked by default on Android/iOS, or the link serves HTML instead of audio.',
    fix: 'Always use direct HTTPS URLs ending in .mp3, .m4a, .aac, or .wav, or test with bundled local files first.',
  },
];
