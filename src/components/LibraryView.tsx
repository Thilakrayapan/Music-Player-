import { useRef, useEffect } from 'react';
import {
  Cloud,
  Heart,
  Play,
  Pause,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatTime } from '../audio/dualAudioEngine';
import { FilterDimension, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface LibraryViewProps {
  tracks: Track[];
  totalCount: number;
  favoriteCount: number;
  currentTrackId: string | null;
  isPlaying: boolean;
  searchQuery: string;
  filterDimension: FilterDimension;
  selectedFacet: string;
  facetOptions: string[];
  onlyFavorites: boolean;
  audioError: string | null;
  onSearchChange: (q: string) => void;
  onFilterDimensionChange: (dim: FilterDimension) => void;
  onSelectFacet: (value: string) => void;
  onToggleOnlyFavorites: () => void;
  onResetFilters: () => void;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  onTogglePlayPause: () => void;
  onToggleFavorite: (trackId: string) => void;
  onRemoveCustomTrack: (trackId: string) => void;
  onOpenFirebaseModal: () => void;
  onDismissError: () => void;
}

const FILTER_TABS: { id: FilterDimension; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'artist', label: 'Artist' },
  { id: 'album', label: 'Album' },
  { id: 'genre', label: 'Genre' },
];

export function LibraryView({
  tracks,
  totalCount,
  favoriteCount,
  currentTrackId,
  isPlaying,
  searchQuery,
  filterDimension,
  selectedFacet,
  facetOptions,
  onlyFavorites,
  audioError,
  onSearchChange,
  onFilterDimensionChange,
  onSelectFacet,
  onToggleOnlyFavorites,
  onResetFilters,
  onPlayTrack,
  onTogglePlayPause,
  onToggleFavorite,
  onRemoveCustomTrack,
  onOpenFirebaseModal,
  onDismissError,
}: LibraryViewProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    filterDimension !== 'all' ||
    selectedFacet !== 'All' ||
    onlyFavorites;

  const visibleQueueIds = tracks.map((t) => t.id);

  return (
    <section aria-label="Music library" className="space-y-6">
      {/* Compact editorial heading row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Library
          </h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {totalCount} tracks · {favoriteCount} favorites · Local playback ready
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenFirebaseModal}
          className="self-start sm:self-auto inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <Cloud size={14} strokeWidth={1.9} className="text-teal-700" aria-hidden="true" />
          <span>Local Mode · Connect Firebase</span>
        </button>
      </div>

      {/* Inline error notice when a custom stream URL fails */}
      {audioError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800"
        >
          <span>{audioError}</span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="text-rose-600 hover:text-rose-900 p-0.5 cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              strokeWidth={1.8}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, artist, album, or genre..."
              aria-label="Search tracks"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Interactive segmented filter control */}
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Filter dimension"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 h-11 shrink-0"
            >
              {FILTER_TABS.map((tab) => {
                const active = filterDimension === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onFilterDimensionChange(tab.id)}
                    className={`h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleOnlyFavorites}
              aria-pressed={onlyFavorites}
              className={`inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                onlyFavorites
                  ? 'border-teal-700 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart
                size={14}
                strokeWidth={1.9}
                fill={onlyFavorites ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Favorites</span>
            </button>
          </div>
        </div>

        {/* Dynamic facet buttons when filtering by Artist, Album, or Genre */}
        {filterDimension !== 'all' && facetOptions.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {facetOptions.map((option) => {
              const active = selectedFacet === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onSelectFacet(option)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results summary when filtered */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
          <span className="tabular-nums">
            Showing {tracks.length} of {totalCount} tracks
          </span>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {/* Clean unboxed track list with hairline dividers */}
      {tracks.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-3">
          <p className="text-base font-semibold text-slate-900">No matching tracks</p>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Try a different search term, switch the filter dimension, or clear your active filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer transition-colors"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="border-t border-slate-200">
          {/* Desktop column header */}
          <div className="hidden sm:grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_76px] items-center gap-4 px-3 py-2.5 text-xs font-medium text-slate-500 border-b border-slate-100">
            <span>Title</span>
            <span>Album</span>
            <span>Genre</span>
            <span className="text-right">Time</span>
          </div>

          <ul role="list" className="divide-y divide-slate-100">
            {tracks.map((track, idx) => {
              const isCurrent = track.id === currentTrackId;
              const isTrackPlaying = isCurrent && isPlaying;

              return (
                <li
                  key={track.id}
                  className={`group flex sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_76px] items-center gap-3 sm:gap-4 px-2 sm:px-3 py-3 transition-colors duration-150 ${
                    isCurrent ? 'bg-teal-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  {/* Primary clickable track info */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isCurrent) {
                        onTogglePlayPause();
                      } else {
                        onPlayTrack(track.id, visibleQueueIds);
                      }
                    }}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-lg"
                  >
                    <span className="hidden sm:flex w-5 items-center justify-center shrink-0">
                      {isTrackPlaying ? (
                        <span className="flex items-end gap-[2px] h-3.5" aria-label="Playing">
                          <span className="w-[2.5px] h-full bg-teal-700 rounded-full eq-bar eq-bar-delay-1" />
                          <span className="w-[2.5px] h-full bg-teal-700 rounded-full eq-bar eq-bar-delay-2" />
                          <span className="w-[2.5px] h-full bg-teal-700 rounded-full eq-bar eq-bar-delay-3" />
                        </span>
                      ) : isCurrent ? (
                        <Play size={13} fill="currentColor" className="text-teal-700 ml-0.5" />
                      ) : (
                        <>
                          <span className="font-mono text-xs tabular-nums text-slate-400 group-hover:hidden">
                            {idx + 1}
                          </span>
                          <Play
                            size={13}
                            fill="currentColor"
                            className="hidden group-hover:block text-slate-800 ml-0.5"
                          />
                        </>
                      )}
                    </span>

                    <CoverArt
                      src={track.coverUrl}
                      alt={`${track.album} cover`}
                      fallbackGradient={track.coverFallbackGradient}
                      sizeClass="w-11 h-11"
                      roundedClass="rounded-lg"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isCurrent ? 'text-teal-800' : 'text-slate-900'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {track.artist}
                        <span className="sm:hidden"> · {track.genre}</span>
                        {track.sourceType === 'local-file' && ' · Local file'}
                        {track.sourceType === 'stream-url' && ' · Stream'}
                      </p>
                    </div>
                  </button>

                  {/* Album column */}
                  <span className="hidden sm:block text-xs text-slate-600 truncate">
                    {track.album}
                  </span>

                  {/* Genre column (unboxed metadata text) */}
                  <span className="hidden sm:block text-xs text-slate-500 truncate">
                    {track.genre}
                  </span>

                  {/* Actions & duration */}
                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    {track.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomTrack(track.id)}
                        aria-label={`Remove ${track.title}`}
                        className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                      >
                        <Trash2 size={14} strokeWidth={1.8} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track.id)}
                      aria-label={
                        track.isFavorite
                          ? `Remove ${track.title} from favorites`
                          : `Save ${track.title} to favorites`
                      }
                      aria-pressed={track.isFavorite}
                      className={`p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                        track.isFavorite
                          ? 'text-teal-700 hover:bg-teal-100/70'
                          : 'text-slate-300 group-hover:text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Heart
                        size={15}
                        strokeWidth={1.8}
                        fill={track.isFavorite ? 'currentColor' : 'none'}
                      />
                    </button>

                    <span className="hidden sm:inline font-mono text-xs tabular-nums text-slate-500 w-10 text-right">
                      {formatTime(track.duration)}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        if (isCurrent) {
                          onTogglePlayPause();
                        } else {
                          onPlayTrack(track.id, visibleQueueIds);
                        }
                      }}
                      aria-label={isTrackPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                      className="sm:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      {isTrackPlaying ? (
                        <Pause size={16} fill="currentColor" strokeWidth={0} className="text-teal-700" />
                      ) : (
                        <Play size={16} fill="currentColor" strokeWidth={0} />
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
