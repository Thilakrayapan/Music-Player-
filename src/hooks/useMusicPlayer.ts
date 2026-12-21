import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DualAudioEngine } from '../audio/dualAudioEngine';
import { activeMusicRepository } from '../repositories/musicRepository';
import {
  FilterDimension,
  NewTrackInput,
  RepeatMode,
  ToastMessage,
  Track,
} from '../types/music';

function shuffleWithAnchor(ids: string[], anchorId: string | null): string[] {
  const pool = anchorId ? ids.filter((id) => id !== anchorId) : [...ids];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return anchorId && ids.includes(anchorId) ? [anchorId, ...pool] : pool;
}

export function useMusicPlayer() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDimension, setFilterDimension] = useState<FilterDimension>('all');
  const [selectedFacet, setSelectedFacet] = useState<string>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.72);
  const [isMuted, setIsMutedState] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [audioError, setAudioError] = useState<string | null>(null);

  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const engineRef = useRef<DualAudioEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef({
    tracks: [] as Track[],
    queueIds: [] as string[],
    currentTrackId: null as string | null,
    repeatMode: 'all' as RepeatMode,
    isShuffled: false,
  });

  stateRef.current = { tracks, queueIds, currentTrackId, repeatMode, isShuffled };

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'neutral') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    [],
  );

  // Hydrate initial state from repository
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [loadedTracks, prefs, checklist] = await Promise.all([
        activeMusicRepository.loadTracks(),
        activeMusicRepository.loadPreferences(),
        activeMusicRepository.loadChecklistProgress(),
      ]);
      if (!active) return;

      setTracks(loadedTracks);
      setVolumeState(prefs.volume);
      setIsMutedState(prefs.isMuted);
      setIsShuffled(prefs.isShuffled);
      setRepeatMode(prefs.repeatMode);
      setCompletedChecklistIds(checklist);

      if (loadedTracks.length > 0) {
        const firstId = loadedTracks[0].id;
        setCurrentTrackId(firstId);
        setDuration(loadedTracks[0].duration);
        setQueueIds(
          prefs.isShuffled
            ? shuffleWithAnchor(
                loadedTracks.map((t) => t.id),
                firstId,
              )
            : loadedTracks.map((t) => t.id),
        );
      }
      setIsLoading(false);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const persistPrefs = useCallback(
    (next: Partial<{ volume: number; isMuted: boolean; isShuffled: boolean; repeatMode: RepeatMode }>) => {
      void activeMusicRepository.savePreferences({
        volume: next.volume ?? volume,
        isMuted: next.isMuted ?? isMuted,
        isShuffled: next.isShuffled ?? isShuffled,
        repeatMode: next.repeatMode ?? repeatMode,
      });
    },
    [volume, isMuted, isShuffled, repeatMode],
  );

  const playTrackById = useCallback(
    async (trackId: string, overrideQueue?: string[]) => {
      const allTracks = stateRef.current.tracks;
      const target = allTracks.find((t) => t.id === trackId);
      const engine = engineRef.current;
      if (!target || !engine) return;

      setAudioError(null);
      setCurrentTrackId(target.id);
      setCurrentTime(0);
      setDuration(target.duration);

      if (overrideQueue && overrideQueue.length > 0) {
        setQueueIds(
          stateRef.current.isShuffled
            ? shuffleWithAnchor(overrideQueue, target.id)
            : overrideQueue,
        );
      } else if (!stateRef.current.queueIds.includes(target.id)) {
        const ids = allTracks.map((t) => t.id);
        setQueueIds(stateRef.current.isShuffled ? shuffleWithAnchor(ids, target.id) : ids);
      }

      engine.loadTrack(target, 0);
      try {
        await engine.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    },
    [],
  );

  const handleTrackEnded = useCallback(() => {
    const { queueIds: q, currentTrackId: curr, repeatMode: rep } = stateRef.current;
    const engine = engineRef.current;
    if (!curr || q.length === 0 || !engine) {
      setIsPlaying(false);
      return;
    }

    if (rep === 'one') {
      engine.seek(0);
      void engine.play();
      setIsPlaying(true);
      return;
    }

    const idx = q.indexOf(curr);
    if (idx >= 0 && idx < q.length - 1) {
      void playTrackById(q[idx + 1]);
    } else if (rep === 'all') {
      void playTrackById(q[0]);
    } else {
      setIsPlaying(false);
      setCurrentTime(0);
      engine.seek(0);
    }
  }, [playTrackById]);

  // Mount audio engine once
  useEffect(() => {
    const engine = new DualAudioEngine({
      onTimeUpdate: (time) => setCurrentTime(time),
      onDurationChange: (dur) => setDuration(dur),
      onEnded: () => handleTrackEnded(),
      onError: (message) => {
        setAudioError(message);
        setIsPlaying(false);
        showToast(message, 'error');
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [handleTrackEnded, showToast]);

  // Sync volume & mute to audio engine
  useEffect(() => {
    engineRef.current?.setVolume(volume);
    engineRef.current?.setMuted(isMuted);
  }, [volume, isMuted]);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null,
    [tracks, currentTrackId],
  );

  // Pre-load initial track silently once hydrated so Play works on first click
  const didPrimeRef = useRef(false);
  useEffect(() => {
    if (!didPrimeRef.current && currentTrack && engineRef.current && !isLoading) {
      didPrimeRef.current = true;
      engineRef.current.loadTrack(currentTrack, 0);
    }
  }, [currentTrack, isLoading]);

  const togglePlayPause = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || !currentTrack) return;

    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    if (!didPrimeRef.current) {
      engine.loadTrack(currentTrack, currentTime);
      didPrimeRef.current = true;
    }

    try {
      await engine.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [isPlaying, currentTrack, currentTime]);

  const seek = useCallback((seconds: number) => {
    setCurrentTime(seconds);
    engineRef.current?.seek(seconds);
  }, []);

  const skipNext = useCallback(() => {
    if (queueIds.length === 0 || !currentTrackId) return;
    const idx = queueIds.indexOf(currentTrackId);
    const nextIdx = idx >= 0 && idx < queueIds.length - 1 ? idx + 1 : 0;
    void playTrackById(queueIds[nextIdx]);
  }, [queueIds, currentTrackId, playTrackById]);

  const skipPrevious = useCallback(() => {
    if (currentTime > 4) {
      seek(0);
      return;
    }
    if (queueIds.length === 0 || !currentTrackId) return;
    const idx = queueIds.indexOf(currentTrackId);
    const prevIdx = idx > 0 ? idx - 1 : queueIds.length - 1;
    void playTrackById(queueIds[prevIdx]);
  }, [currentTime, queueIds, currentTrackId, playTrackById, seek]);

  const toggleShuffle = useCallback(() => {
    const nextShuffled = !isShuffled;
    setIsShuffled(nextShuffled);
    persistPrefs({ isShuffled: nextShuffled });

    const allIds = queueIds.length > 0 ? queueIds : tracks.map((t) => t.id);
    if (nextShuffled) {
      setQueueIds(shuffleWithAnchor(allIds, currentTrackId));
      showToast('Shuffle enabled');
    } else {
      setQueueIds(tracks.map((t) => t.id));
      showToast('Shuffle off');
    }
  }, [isShuffled, queueIds, tracks, currentTrackId, persistPrefs, showToast]);

  const cycleRepeatMode = useCallback(() => {
    const nextMode: RepeatMode =
      repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
    setRepeatMode(nextMode);
    persistPrefs({ repeatMode: nextMode });

    const label =
      nextMode === 'all'
        ? 'Repeat all tracks'
        : nextMode === 'one'
          ? 'Repeat current track'
          : 'Repeat off';
    showToast(label);
  }, [repeatMode, persistPrefs, showToast]);

  const setVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.min(Math.max(0, nextVolume), 1);
      setVolumeState(clamped);
      const nextMuted = clamped === 0;
      setIsMutedState(nextMuted);
      persistPrefs({ volume: clamped, isMuted: nextMuted });
    },
    [persistPrefs],
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMutedState(nextMuted);
    persistPrefs({ isMuted: nextMuted });
  }, [isMuted, persistPrefs]);

  const toggleFavorite = useCallback(
    async (trackId: string) => {
      const target = tracks.find((t) => t.id === trackId);
      if (!target) return;
      const nextValue = !target.isFavorite;
      setTracks((prev) =>
        prev.map((t) => (t.id === trackId ? { ...t, isFavorite: nextValue } : t)),
      );
      await activeMusicRepository.toggleFavorite(trackId, nextValue);
      showToast(
        nextValue ? `Saved "${target.title}" to favorites` : `Removed "${target.title}" from favorites`,
      );
    },
    [tracks, showToast],
  );

  const addCustomTrack = useCallback(
    async (input: NewTrackInput) => {
      const created = await activeMusicRepository.saveCustomTrack(input);
      setTracks((prev) => [created, ...prev]);
      setQueueIds((prev) => [created.id, ...prev]);
      showToast(`Added "${created.title}" to your library`, 'success');
      return created;
    },
    [showToast],
  );

  const removeCustomTrack = useCallback(
    async (trackId: string) => {
      const target = tracks.find((t) => t.id === trackId);
      if (!target || !target.isCustom) return;
      if (target.sourceType === 'local-file' && target.streamUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.streamUrl);
      }
      await activeMusicRepository.deleteCustomTrack(trackId);
      const remaining = tracks.filter((t) => t.id !== trackId);
      setTracks(remaining);
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      if (currentTrackId === trackId && remaining.length > 0) {
        void playTrackById(remaining[0].id, remaining.map((t) => t.id));
      }
      showToast(`Removed "${target.title}"`);
    },
    [tracks, currentTrackId, playTrackById, showToast],
  );

  const handleFilterDimensionChange = useCallback((dim: FilterDimension) => {
    setFilterDimension(dim);
    setSelectedFacet('All');
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setFilterDimension('all');
    setSelectedFacet('All');
    setOnlyFavorites(false);
  }, []);

  const toggleChecklistItem = useCallback((itemId: string) => {
    setCompletedChecklistIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      void activeMusicRepository.saveChecklistProgress(next);
      return next;
    });
  }, []);

  const resetChecklistProgress = useCallback(() => {
    setCompletedChecklistIds([]);
    void activeMusicRepository.saveChecklistProgress([]);
    showToast('Checklist progress cleared');
  }, [showToast]);

  // Derived facet options for Artist / Album / Genre
  const facetOptions = useMemo(() => {
    if (filterDimension === 'all') return [];
    const values = new Set<string>();
    tracks.forEach((track) => {
      if (filterDimension === 'artist') values.add(track.artist);
      if (filterDimension === 'album') values.add(track.album);
      if (filterDimension === 'genre') values.add(track.genre);
    });
    return ['All', ...Array.from(values).sort((a, b) => a.localeCompare(b))];
  }, [tracks, filterDimension]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((track) => {
      if (onlyFavorites && !track.isFavorite) return false;

      if (filterDimension !== 'all' && selectedFacet !== 'All') {
        if (filterDimension === 'artist' && track.artist !== selectedFacet) return false;
        if (filterDimension === 'album' && track.album !== selectedFacet) return false;
        if (filterDimension === 'genre' && track.genre !== selectedFacet) return false;
      }

      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.album.toLowerCase().includes(q) ||
        track.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, searchQuery, filterDimension, selectedFacet, onlyFavorites]);

  const orderedQueueTracks = useMemo(() => {
    const map = new Map(tracks.map((t) => [t.id, t]));
    return queueIds.map((id) => map.get(id)).filter((t): t is Track => Boolean(t));
  }, [tracks, queueIds]);

  const favoriteCount = useMemo(() => tracks.filter((t) => t.isFavorite).length, [tracks]);

  return {
    tracks,
    filteredTracks,
    orderedQueueTracks,
    isLoading,
    favoriteCount,
    currentTrack,
    currentTrackId,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    audioError,
    searchQuery,
    setSearchQuery,
    filterDimension,
    setFilterDimension: handleFilterDimensionChange,
    selectedFacet,
    setSelectedFacet,
    facetOptions,
    onlyFavorites,
    setOnlyFavorites,
    resetFilters,
    playTrackById,
    togglePlayPause,
    seek,
    skipNext,
    skipPrevious,
    toggleShuffle,
    cycleRepeatMode,
    setVolume,
    toggleMute,
    toggleFavorite,
    addCustomTrack,
    removeCustomTrack,
    completedChecklistIds,
    toggleChecklistItem,
    resetChecklistProgress,
    toast,
    showToast,
    clearAudioError: () => setAudioError(null),
  };
}
