import { SEED_TRACKS } from '../data/seedCatalog';
import { NewTrackInput, PlayerPreferences, Track } from '../types/music';

/**
 * Clean Repository interface mirroring the Flutter architecture guide.
 * UI state controllers depend only on this contract, keeping storage swappable
 * between LocalMusicRepository (default) and FirestoreMusicRepository (Spark plan).
 */
export interface MusicRepository {
  readonly modeLabel: string;
  loadTracks(): Promise<Track[]>;
  saveCustomTrack(input: NewTrackInput): Promise<Track>;
  deleteCustomTrack(trackId: string): Promise<void>;
  toggleFavorite(trackId: string, isFavorite: boolean): Promise<void>;
  loadPreferences(): Promise<PlayerPreferences>;
  savePreferences(prefs: PlayerPreferences): Promise<void>;
  loadChecklistProgress(): Promise<string[]>;
  saveChecklistProgress(completedIds: string[]): Promise<void>;
}

const STORAGE_KEYS = {
  favorites: 'cadence.favorites.v1',
  customTracks: 'cadence.customTracks.v1',
  preferences: 'cadence.preferences.v1',
  checklist: 'cadence.checklist.v1',
} as const;

const DEFAULT_PREFERENCES: PlayerPreferences = {
  volume: 0.72,
  isMuted: false,
  isShuffled: false,
  repeatMode: 'all',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode failures gracefully.
  }
}

export class LocalMusicRepository implements MusicRepository {
  readonly modeLabel = 'Local Storage';

  async loadTracks(): Promise<Track[]> {
    const favoriteIds = new Set(safeReadJson<string[]>(STORAGE_KEYS.favorites, []));
    const hasSavedFavorites = window.localStorage.getItem(STORAGE_KEYS.favorites) !== null;
    const savedCustom = safeReadJson<Track[]>(STORAGE_KEYS.customTracks, []);

    const seeded = SEED_TRACKS.map((track) => ({
      ...track,
      isFavorite: hasSavedFavorites ? favoriteIds.has(track.id) : track.isFavorite,
    }));

    // Local-file blob URLs cannot survive full page reloads, so only persist stream URLs.
    const validCustom = savedCustom
      .filter((t) => t.sourceType === 'stream-url' && typeof t.streamUrl === 'string')
      .map((track) => ({
        ...track,
        isFavorite: hasSavedFavorites ? favoriteIds.has(track.id) : track.isFavorite,
      }));

    return [...validCustom, ...seeded];
  }

  async saveCustomTrack(input: NewTrackInput): Promise<Track> {
    const newTrack: Track = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: input.title.trim() || 'Untitled Track',
      artist: input.artist.trim() || 'Unknown Artist',
      album: input.album.trim() || 'Single',
      genre: input.genre.trim() || 'Other',
      year: new Date().getFullYear(),
      duration: Math.max(1, Math.round(input.duration || 180)),
      coverUrl: '',
      coverFallbackGradient:
        input.sourceType === 'local-file'
          ? 'from-teal-100 via-cyan-50 to-slate-200'
          : 'from-slate-200 via-stone-100 to-teal-100',
      sourceType: input.sourceType,
      streamUrl: input.streamUrl,
      isFavorite: false,
      isCustom: true,
    };

    if (input.sourceType === 'stream-url') {
      const existing = safeReadJson<Track[]>(STORAGE_KEYS.customTracks, []);
      safeWriteJson(STORAGE_KEYS.customTracks, [newTrack, ...existing]);
    }

    return newTrack;
  }

  async deleteCustomTrack(trackId: string): Promise<void> {
    const existing = safeReadJson<Track[]>(STORAGE_KEYS.customTracks, []);
    safeWriteJson(
      STORAGE_KEYS.customTracks,
      existing.filter((t) => t.id !== trackId),
    );
  }

  async toggleFavorite(trackId: string, isFavorite: boolean): Promise<void> {
    const defaultFavorites = SEED_TRACKS.filter((t) => t.isFavorite).map((t) => t.id);
    const hasKey = window.localStorage.getItem(STORAGE_KEYS.favorites) !== null;
    const saved = safeReadJson<string[]>(STORAGE_KEYS.favorites, defaultFavorites);
    const set = new Set(hasKey && Array.isArray(saved) ? saved : defaultFavorites);

    if (isFavorite) {
      set.add(trackId);
    } else {
      set.delete(trackId);
    }

    safeWriteJson(STORAGE_KEYS.favorites, Array.from(set));
  }

  async loadPreferences(): Promise<PlayerPreferences> {
    const saved = safeReadJson<Partial<PlayerPreferences>>(STORAGE_KEYS.preferences, {});
    return {
      volume:
        typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1
          ? saved.volume
          : DEFAULT_PREFERENCES.volume,
      isMuted: Boolean(saved.isMuted),
      isShuffled: Boolean(saved.isShuffled),
      repeatMode:
        saved.repeatMode === 'off' || saved.repeatMode === 'all' || saved.repeatMode === 'one'
          ? saved.repeatMode
          : DEFAULT_PREFERENCES.repeatMode,
    };
  }

  async savePreferences(prefs: PlayerPreferences): Promise<void> {
    safeWriteJson(STORAGE_KEYS.preferences, prefs);
  }

  async loadChecklistProgress(): Promise<string[]> {
    const saved = safeReadJson<string[]>(STORAGE_KEYS.checklist, []);
    return Array.isArray(saved) ? saved : [];
  }

  async saveChecklistProgress(completedIds: string[]): Promise<void> {
    safeWriteJson(STORAGE_KEYS.checklist, completedIds);
  }
}

export const activeMusicRepository: MusicRepository = new LocalMusicRepository();

/**
 * Reference blueprint snippet shown in the Firebase Connection modal.
 * Keeping audio files out of Cloud Storage ensures zero billing on Spark plan.
 */
export const FIRESTORE_REPO_BLUEPRINT = `// Swap activeMusicRepository in src/repositories/musicRepository.ts
// after provisioning Firebase Auth (Google) + Cloud Firestore (Spark plan).
import { collection, doc, getDocs, limit, query, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from './firebaseClient';

export async function syncFavoriteToFirestore(trackId: string, isFavorite: boolean) {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const ref = doc(db, 'users', uid, 'favorites', trackId);
  if (isFavorite) {
    await setDoc(ref, { savedAt: Date.now() });
  } else {
    await deleteDoc(ref);
  }
}

export async function fetchCatalogFromFirestore() {
  const q = query(collection(db, 'tracks'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}`;
