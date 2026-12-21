import {
  BookOpen,
  Disc3,
  Heart,
  Library,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../audio/dualAudioEngine';
import { ActiveView, RepeatMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface PlayerDockProps {
  track: Track | null;
  activeView: ActiveView;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  onSelectView: (view: ActiveView) => void;
  onTogglePlayPause: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
}

export function PlayerDock({
  track,
  activeView,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffled,
  repeatMode,
  onSelectView,
  onTogglePlayPause,
  onSeek,
  onNext,
  onPrevious,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
}: PlayerDockProps) {
  const safeDuration = Math.max(duration, 1);
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const volumePercent = isMuted ? 0 : Math.round(volume * 100);

  const repeatLabel =
    repeatMode === 'one'
      ? 'Repeat one track'
      : repeatMode === 'all'
        ? 'Repeat all tracks'
        : 'Repeat off';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
      {/* Hairline clickable progress bar along top edge (compact mobile + desktop cue) */}
      <div className="md:hidden h-[2px] w-full bg-slate-100">
        <div
          className="h-full bg-teal-700 transition-[width] duration-150"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Desktop full persistent playback dock */}
      <div className="hidden md:grid max-w-7xl mx-auto px-6 lg:px-8 h-20 grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] items-center gap-6">
        {/* Track metadata */}
        <div className="flex items-center gap-3.5 min-w-0">
          {track ? (
            <>
              <button
                type="button"
                onClick={() => onSelectView('now-playing')}
                className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md"
                aria-label={`Open now playing view for ${track.title}`}
              >
                <CoverArt
                  src={track.coverUrl}
                  alt={`${track.album} cover art`}
                  fallbackGradient={track.coverFallbackGradient}
                  sizeClass="w-12 h-12"
                  roundedClass="rounded-md"
                />
              </button>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onSelectView('now-playing')}
                  className="block text-sm font-semibold text-slate-900 hover:text-teal-700 truncate max-w-full text-left cursor-pointer transition-colors"
                >
                  {track.title}
                </button>
                <p className="text-xs text-slate-500 truncate">
                  {track.artist} · {track.album}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(track.id)}
                aria-label={track.isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                aria-pressed={track.isFavorite}
                className={`p-2 rounded-full cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  track.isFavorite
                    ? 'text-teal-700 hover:bg-teal-50'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Heart
                  size={17}
                  strokeWidth={1.8}
                  fill={track.isFavorite ? 'currentColor' : 'none'}
                />
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-400">Select a track to play</p>
          )}
        </div>

        {/* Transport & Seek scrubber */}
        <div className="flex flex-col items-center justify-center gap-1 min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={isShuffled}
              title={isShuffled ? 'Shuffle on' : 'Shuffle off'}
              className={`p-2 rounded-full cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                isShuffled
                  ? 'text-teal-700 bg-teal-50'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Shuffle size={16} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous track"
              className="p-2 rounded-full text-slate-700 hover:text-slate-950 hover:bg-slate-100 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <SkipBack size={18} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              disabled={!track}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700"
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" strokeWidth={0} />
              ) : (
                <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="p-2 rounded-full text-slate-700 hover:text-slate-950 hover:bg-slate-100 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <SkipForward size={18} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={repeatLabel}
              title={repeatLabel}
              className={`p-2 rounded-full cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                repeatMode !== 'off'
                  ? 'text-teal-700 bg-teal-50'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 size={16} strokeWidth={1.9} />
              ) : (
                <Repeat size={16} strokeWidth={1.8} />
              )}
            </button>
          </div>

          <div className="w-full max-w-md flex items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-slate-500 w-9 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="cadence-range"
              style={
                {
                  '--range-track': `linear-gradient(to right, #0f766e ${progressPercent}%, #e2e8f0 ${progressPercent}%)`,
                } as React.CSSProperties
              }
            />
            <span className="font-mono text-[11px] tabular-nums text-slate-500 w-9 shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Volume */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            {isMuted || volume === 0 ? (
              <VolumeX size={18} strokeWidth={1.8} />
            ) : (
              <Volume2 size={18} strokeWidth={1.8} />
            )}
          </button>
          <div className="w-24">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="cadence-range"
              style={
                {
                  '--range-track': `linear-gradient(to right, #0f766e ${volumePercent}%, #e2e8f0 ${volumePercent}%)`,
                } as React.CSSProperties
              }
            />
          </div>
        </div>
      </div>

      {/* Mobile compact thumb-zone mini-player + navigation bar */}
      <div className="md:hidden">
        {track && activeView !== 'now-playing' && (
          <div className="px-3 h-12 flex items-center gap-2.5 border-b border-slate-100">
            <button
              type="button"
              onClick={() => onSelectView('now-playing')}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <CoverArt
                src={track.coverUrl}
                alt={`${track.album} cover art`}
                fallbackGradient={track.coverFallbackGradient}
                sizeClass="w-8 h-8"
                roundedClass="rounded"
                iconSize={15}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate leading-tight">
                  {track.title}
                </p>
                <p className="text-[11px] text-slate-500 truncate leading-tight">
                  {track.artist}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-teal-700 cursor-pointer"
            >
              {isPlaying ? (
                <Pause size={20} fill="currentColor" strokeWidth={0} />
              ) : (
                <Play size={20} fill="currentColor" strokeWidth={0} />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <SkipForward size={18} strokeWidth={1.8} />
            </button>
          </div>
        )}

        <nav aria-label="Mobile navigation" className="grid grid-cols-3 h-14">
          {[
            { id: 'library' as ActiveView, label: 'Library', icon: Library },
            { id: 'now-playing' as ActiveView, label: 'Playing', icon: Disc3 },
            { id: 'guide' as ActiveView, label: 'Guide', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
                  active ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.1 : 1.7} />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
