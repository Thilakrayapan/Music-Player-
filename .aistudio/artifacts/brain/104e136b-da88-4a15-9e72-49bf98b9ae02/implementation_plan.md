# Cadence — Minimal Music Player & Flutter + Firebase Blueprint

Cadence is a clean, light-theme music player prototype designed to run immediately in a local browser while remaining ready to connect directly to a Firebase Spark (free) plan backend. It pairs real audio playback and library filtering with an interactive, step-by-step Flutter and Firebase local setup checklist structured around senior-level Clean Architecture standards.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Please review the confirmed choices below and confirm the remaining open decision before I begin building.

- **Confirmed — Deliverable Structure**: A locally workable interactive prototype that runs out of the box with zero external dependencies, architected so it connects cleanly to Firebase when desired.
- **Confirmed — Visual Aesthetic**: Minimal, crisp light theme focused on calm whitespace, high-legibility typography, and uncluttered audio controls.
- **Confirmed — Firebase Tier**: Designed specifically for the **Firebase Spark (Free) Plan**—using Authentication (Google Sign-In, free up to 50k MAUs) and Cloud Firestore (50k daily reads / 20k daily writes free) while avoiding Cloud Storage (which requires a paid Blaze billing plan on new projects).
- **Confirmed — Core Features**: Playable audio with seek, shuffle, and repeat; live search and filtering by artist, album, or genre; and an interactive step-by-step Flutter & Firebase local run checklist.
- **Open Choice — Optional Live Cloud Sync**: By default, the app starts in Local Mode (persisting likes, custom tracks, queue state, and checklist progress in browser storage). If you would like me to provision a real Firebase project and deploy Firestore rules for live cloud sync in this workspace as well, confirm when approving the plan and I will trigger the interactive Firebase setup prompt.

---

### 1. Overview & Core Concept

- **What It Does**: Provides a serene, distraction-free music player experience alongside a practical engineering companion for building and running the equivalent native Flutter + Firebase app locally.
- **Target Audience**: App developers and students prototyping a clean cross-platform music player on Firebase's free tier who want both an immediately usable reference prototype and clear, error-free local setup guidance.
- **Key Value**: Eliminates the two biggest hurdles in Flutter + Firebase audio prototyping—getting reliable local playback working first, and staying strictly within Firebase's $0/month Spark plan without hitting billing walls or configuration errors.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Browse & Discover (Library)**: Users land on a clean desktop-to-mobile responsive library showcasing curated tracks with custom album art. A single search input and segmented filter controls let listeners narrow tracks by All, Artist, Album, or Genre instantly, with quiet count feedback and a one-click clear/empty state.
  2. **Listen & Control (Player)**: Clicking any track starts real audio immediately inside a persistent bottom playback dock (or full Now Playing view on desktop/mobile expand). Users can scrub the seek bar smoothly, toggle Play/Pause, skip Previous/Next, toggle **Shuffle**, cycle **Repeat** (Off / All / One), adjust volume/mute, and like tracks.
  3. **Add Local Audio / Custom Stream**: Users can optionally drop in a local audio file from their computer (played directly via browser object URL, never uploaded to paid storage) or save an HTTPS audio metadata entry, mirroring how a Spark-plan Flutter app plays bundled assets or streamed links.
  4. **Flutter & Firebase Local Setup Checklist**: A dedicated Setup Guide tab presents an ordered, checkable workflow covering prerequisites, Flutter & Firebase CLI setup, Spark-plan package selection, Clean Architecture blueprint, Firestore free-tier rules, and troubleshooting steps—saving completion progress across reloads.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Crisp Scandinavian studio minimalism—airy, disciplined, and tactile with generous whitespace and hairline dividers instead of stacked boxes or decorative pills.
  - *Color Palette & Mood (60-30-10)*:
    - **Canvas (60%)**: Pure crisp white (`#FFFFFF`) and barely-tinted cool paper (`#F8FAFC`).
    - **Structural Surfaces (30%)**: Soft neutral gray (`#F1F5F9`) active surfaces, hairline dividers (`#E2E8F0`), deep charcoal primary text (`#0F172A`), and slate secondary metadata (`#475569` / `#64748B`).
    - **Accent (10%)**: Calm pine teal (`#0F766E`, hover `#115E59`) reserved strictly for active playback progress, active shuffle/repeat/filter indicators, and primary CTAs.
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for crisp geometric headings and track titles, `DM Sans` for comfortable body and guide prose, and `JetBrains Mono` with tabular numerals (`tabular-nums`) for timestamps, durations, checklist commands, and Flutter code snippets. All metadata renders as quiet unboxed text with `·` separators rather than rounded pill badges.
  - *Component Styling & Layout*:
    - **Desktop (1440px baseline)**: Clean 3-zone single-line top bar (`Cadence` wordmark — Library, Now Playing, Flutter Guide links — one primary `Connect Firebase` / `Add Track` action), balanced 2-column workspace (`Library / Guide` main canvas + sticky `Now Playing` preview panel on larger screens), and a slim persistent bottom playback bar.
    - **Mobile (375px–430px)**: Ergonomic thumb-zone layout with $\ge 44 \times 44\text{px}$ tap targets, compact sticky top bar, single-column scrollable track rows with hairline separators, and a slim fixed bottom player + navigation bar respecting the 15% aggregate sticky surface budget.
  - *Interactive Feedback & Motion*: Smooth $\le 200\text{ms}$ compositor-only transitions (`transform`, `opacity`) for active row highlight, seek hover preview, drawer expand, and toast notifications (e.g., "Added to Favorites", "Command copied", "Checklist progress saved"). Respects `prefers-reduced-motion` and full keyboard accessibility (Space = play/pause, Left/Right = seek, `/` = focus search).

---

### 3. Key Product Decisions & Trade-Offs

- **Local Audio Synthesis + User File Support (Zero Broken Streams)**
  - *Chosen Approach*: Ship 6 original, musically distinct tracks synthesized directly inside the browser using the Web Audio API (warm chords, gentle arpeggios, basslines, soft percussion, real scrubbable duration and seek progress), plus real HTML5 audio support for user-selected local `.mp3`/`.wav`/`.m4a` files or custom HTTPS URLs.
  - *Why*: External free MP3 links often break, block cross-origin playback, or lag. A built-in Web Audio engine guarantees instant, reliable, offline-capable playback right on first load while keeping the architecture identical to an audio player engine in Flutter (`just_audio`).
  - *Alternatives Considered*: Hotlinking third-party demo MP3s (fragile, CORS errors, fails offline).

- **Firebase Spark (Free) Plan Architecture (Metadata in Firestore, Audio Outside Storage)**
  - *Chosen Approach*: Store only lightweight JSON metadata (tracks, favorites, recent history, user preferences) in Cloud Firestore and authenticate with Google Sign-In. Keep audio files local/bundled or linked via HTTPS URLs rather than Cloud Storage.
  - *Why*: Cloud Storage for Firebase requires a Blaze (pay-as-you-go) billing account on new projects. Keeping the app strictly within Auth + Firestore guarantees true **$0/month free-tier prototyping** while staying well under the 50k daily read / 20k daily write limits.
  - *Alternatives Considered*: Requiring Firebase Storage uploads (blocked on Spark free plan) or Phone/SMS Auth (requires Blaze plan).

- **Repository Adapter Pattern (Local-First, Firebase-Ready)**
  - *Chosen Approach*: Isolate data access behind a clean `MusicRepository` interface with a default `LocalMusicRepository` (backed by browser storage) and a ready-to-wire `FirestoreMusicRepository` stub/implementation mirroring the exact Flutter Clean Architecture blueprint shown in the setup guide.
  - *Why*: Matches senior Flutter engineering standards (`Riverpod` / `ChangeNotifier` -> `Repository` -> `DataSource`), making local prototyping effortless today and cloud sync a clean configuration flip tomorrow.

- **Custom Generated Album Artwork**
  - *Chosen Approach*: Generate 6 cohesive, minimal editorial square album covers using image generation (zero external placeholder URLs), each paired with a subtle styled gradient fallback container so visuals remain crisp under any condition.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                          UI Shell (Light Theme)                         │
│  ┌──────────────┐   ┌───────────────────┐   ┌────────────────────────┐  │
│  │  Top Header  │   │  Main Views       │   │  Persistent Mini/Full  │  │
│  │  (3-Zone)    │   │  · Library/Search │   │  Audio Player Bar      │  │
│  │  & Mobile    │   │  · Now Playing    │   │  Seek · Shuffle ·      │  │
│  │  Thumb Nav   │   │  · Flutter Guide  │   │  Repeat · Volume       │  │
│  └──────────────┘   └───────────────────┘   └────────────────────────┘  │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                     ┌────────────▼────────────┐
                     │   State & Audio Engine  │
                     │  · PlayerController     │
                     │    (Queue, Shuffle,     │
                     │     Repeat, Seek)       │
                     │  · DualAudioEngine      │
                     │    (WebAudio Synth +    │
                     │     HTML5 File/URL)     │
                     │  · LibraryState         │
                     └────────────┬────────────┘
                                  │
                     ┌────────────▼────────────┐
                     │   MusicRepository       │
                     │   (Clean Interface)     │
                     └──────┬───────────┬──────┘
                            │           │
            ┌───────────────▼──┐     ┌──▼────────────────────┐
            │ LocalDataSource  │     │ FirebaseDataSource    │
            │ (Active Default) │     │ (Spark Plan Ready)    │
            │ · Seeded Catalog │     │ · Google Sign-In      │
            │ · Local Likes    │     │ · Cloud Firestore     │
            │ · Checklist Prog │     │   Metadata Sync       │
            └──────────────────┘     └───────────────────────┘
```

- **Data Model & State**:
  - **Track**: Unique ID, title, artist, album, genre, duration (seconds), cover art path, audio source type (`synth` | `local-file` | `stream-url`), optional stream URL, musical preset config (for offline synth tracks), and `isFavorite` flag.
  - **Player State**: Current track ID, active queue order, shuffled queue permutation, `isPlaying`, `currentTime`, `duration`, `volume`, `isMuted`, `isShuffled`, and `repeatMode` (`off` | `all` | `one`).
  - **Filter State**: Search query string, active filter dimension (`all` | `artist` | `album` | `genre`), and selected facet value.
  - **Setup Checklist State**: Ordered steps grouped into Prerequisites, Flutter Project Setup, Firebase Spark Configuration, Clean Architecture Wiring, and Local Run & Troubleshooting, each storing a checkable completion boolean and copyable command/code snippet.
  - **Firestore Schema Readiness (Spark Plan)**: Compact documents keeping read/write costs minimal: public/curated `tracks/{trackId}` metadata, user-scoped `users/{uid}/favorites/{trackId}`, and `users/{uid}/preferences/player` (bounded, no large arrays or binary blobs).

- **Interactive Component & State Mapping**:
  - **Search & Filter Controls** → Debounced/instant filter derivation over the track catalog matching title, artist, album, or genre; displays clear result counts and an empty-state reset button when no tracks match.
  - **Track Row & Cover Click** → Loads track into `PlayerController`, builds active queue from current filtered list, initializes `DualAudioEngine`, and starts playback cleanly.
  - **Seek Scrubber & Transport Controls** → Scrubbing updates visual position immediately and seeks either the Web Audio scheduler or HTML5 `<audio>` element on commit; Shuffle computes a Fisher–Yates permutation keeping the current track pinned first; Repeat cycles `off` → `all` → `one` with clear active icon + label state.
  - **Add Track Modal** → Accepts either a local audio file (drag/pick `.mp3`/`.wav`/`.m4a`/`.ogg` with duration auto-detection) or validated HTTPS stream metadata (title, artist, album, genre, URL) and appends it to the active library immediately.
  - **Setup Checklist View** → Checkboxes persist completion progress immediately; one-click Copy buttons copy CLI commands, `pubspec.yaml` dependencies, Dart repository snippets, and Firestore rules with confirmation toasts; troubleshooting accordions expand common local run fixes (`flutter doctor`, Android `minSdkVersion`, `flutterfire configure`, CORS/Spark plan limits).
  - **Keyboard & Error Handling** → Safe error banners if a custom stream URL fails to load or audio playback is blocked by browser policy, with one-click recovery back to the local catalog.
