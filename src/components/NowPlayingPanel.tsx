import {
  Heart,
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
import { RepeatMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface NowPlayingPanelProps {
  track: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  variant?: 'sidebar' | 'full';
  onTogglePlayPause: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayTrack: (trackId: string) => void;
}

export function NowPlayingPanel({
  track,
  queue,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffled,
  repeatMode,
  variant = 'sidebar',
  onTogglePlayPause,
  onSeek,
  onNext,
  onPrevious,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onPlayTrack,
}: NowPlayingPanelProps) {
  if (!track) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center">
        <p className="text-sm text-slate-500">Pick any track from your library to begin listening.</p>
      </div>
    );
  }

  const safeDuration = Math.max(duration, 1);
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const volumePercent = isMuted ? 0 : Math.round(volume * 100);

  const sourceDescription =
    track.sourceType === 'synth' && track.synthPreset
      ? `Offline Synth · ${track.synthPreset.keyLabel} · ${track.synthPreset.bpm} BPM`
      : track.sourceType === 'local-file'
        ? 'Local Audio File · Device Playback'
        : 'HTTPS Audio Stream';

  const currentIdx = queue.findIndex((t) => t.id === track.id);
  const upNext =
    currentIdx >= 0
      ? [...queue.slice(currentIdx + 1), ...queue.slice(0, currentIdx)].slice(0, 4)
      : queue.slice(0, 4);

  const repeatText =
    repeatMode === 'one' ? 'Repeat One' : repeatMode === 'all' ? 'Repeat All' : 'Repeat Off';

  const isFull = variant === 'full';

  return (
    <div className={isFull ? 'max-w-4xl mx-auto' : ''}>
      <div
        className={
          isFull
            ? 'grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 lg:gap-12 items-start'
            : 'p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-5'
        }
      >
        {/* Artwork + Player Controls */}
        <div className="space-y-5">
          {!isFull && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Now Playing</span>
              <span className="text-xs text-slate-400">
                {isShuffled ? 'Shuffled' : 'In Order'}
              </span>
            </div>
          )}

          <CoverArt
            src={track.coverUrl}
            alt={`${track.title} by ${track.artist}`}
            fallbackGradient={track.coverFallbackGradient}
            sizeClass="w-full aspect-square"
            roundedClass="rounded-xl"
            iconSize={48}
            className="shadow-xs"
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                className={`${
                  isFull ? 'text-2xl sm:text-3xl' : 'text-lg'
                } font-bold tracking-tight text-slate-900 truncate`}
              >
                {track.title}
              </h2>
              <p className="text-sm text-slate-600 truncate mt-0.5">
                {track.artist} · {track.album}
              </p>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">
                {track.genre} · {track.year} · {sourceDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              aria-label={track.isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              aria-pressed={track.isFavorite}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                track.isFavorite
                  ? 'text-teal-700 bg-teal-50 hover:bg-teal-100'
                  : 'text-slate-400 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Heart
                size={20}
                strokeWidth={1.8}
                fill={track.isFavorite ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          {/* Seek scrubber */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track"
              className="cadence-range"
              style={
                {
                  '--range-track': `linear-gradient(to right, #0f766e ${progressPercent}%, #cbd5e1 ${progressPercent}%)`,
                } as React.CSSProperties
              }
            />
            <div className="flex items-center justify-between font-mono text-xs tabular-nums text-slate-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Primary transport controls */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={isShuffled}
              title={isShuffled ? 'Shuffle On' : 'Shuffle Off'}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                isShuffled
                  ? 'text-teal-700 bg-teal-50'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Shuffle size={18} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous track"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-200/70 cursor-pointer transition-colors"
            >
              <SkipBack size={21} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-14 h-14 rounded-full bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700"
            >
              {isPlaying ? (
                <Pause size={24} fill="currentColor" strokeWidth={0} />
              ) : (
                <Play size={24} fill="currentColor" strokeWidth={0} className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-200/70 cursor-pointer transition-colors"
            >
              <SkipForward size={21} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={repeatText}
              title={repeatText}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                repeatMode !== 'off'
                  ? 'text-teal-700 bg-teal-50'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 size={18} strokeWidth={1.9} />
              ) : (
                <Repeat size={18} strokeWidth={1.8} />
              )}
            </button>
          </div>

          {/* Volume control */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume level"
              className="cadence-range"
              style={
                {
                  '--range-track': `linear-gradient(to right, #0f766e ${volumePercent}%, #cbd5e1 ${volumePercent}%)`,
                } as React.CSSProperties
              }
            />
            <span className="font-mono text-[11px] tabular-nums text-slate-500 w-8 text-right">
              {volumePercent}%
            </span>
          </div>
        </div>

        {/* Up Next Queue */}
        <div className={isFull ? 'space-y-4 pt-2' : 'pt-4 border-t border-slate-200/80 space-y-3'}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Up Next</h3>
            <span className="text-xs text-slate-500">
              {isShuffled ? 'Shuffle active' : 'Library order'} · {repeatText}
            </span>
          </div>

          <ul role="list" className="divide-y divide-slate-200/70">
            {upNext.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onPlayTrack(item.id)}
                  className="w-full py-2.5 px-2 -mx-2 rounded-lg flex items-center gap-3 text-left hover:bg-slate-200/50 cursor-pointer transition-colors"
                >
                  <CoverArt
                    src={item.coverUrl}
                    alt={`${item.album} cover`}
                    fallbackGradient={item.coverFallbackGradient}
                    sizeClass="w-10 h-10"
                    roundedClass="rounded-md"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.artist} · {item.genre}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                    {formatTime(item.duration)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
