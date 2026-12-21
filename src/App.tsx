import { useEffect, useState } from 'react';
import { AddTrackModal } from './components/AddTrackModal';
import { FirebaseConnectModal } from './components/FirebaseConnectModal';
import { FlutterGuideView } from './components/FlutterGuideView';
import { LibraryView } from './components/LibraryView';
import { NowPlayingPanel } from './components/NowPlayingPanel';
import { PlayerDock } from './components/PlayerDock';
import { TopBar } from './components/TopBar';
import { useMusicPlayer } from './hooks/useMusicPlayer';
import { ActiveView } from './types/music';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('library');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);

  const player = useMusicPlayer();

  // Global keyboard shortcuts for effortless listening
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (isFormField || isAddModalOpen || isFirebaseModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        void player.togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        player.seek(Math.min(player.duration, player.currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        player.seek(Math.max(0, player.currentTime - 5));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [player, isAddModalOpen, isFirebaseModalOpen]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenAddTrack={() => setIsAddModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-36 md:pb-28">
        {player.isLoading ? (
          <div className="py-24 text-center text-sm text-slate-400">Loading library...</div>
        ) : activeView === 'library' ? (
          <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 lg:gap-10 items-start">
            <LibraryView
              tracks={player.filteredTracks}
              totalCount={player.tracks.length}
              favoriteCount={player.favoriteCount}
              currentTrackId={player.currentTrackId}
              isPlaying={player.isPlaying}
              searchQuery={player.searchQuery}
              filterDimension={player.filterDimension}
              selectedFacet={player.selectedFacet}
              facetOptions={player.facetOptions}
              onlyFavorites={player.onlyFavorites}
              audioError={player.audioError}
              onSearchChange={player.setSearchQuery}
              onFilterDimensionChange={player.setFilterDimension}
              onSelectFacet={player.setSelectedFacet}
              onToggleOnlyFavorites={() => player.setOnlyFavorites((v) => !v)}
              onResetFilters={player.resetFilters}
              onPlayTrack={(trackId, queueIds) => void player.playTrackById(trackId, queueIds)}
              onTogglePlayPause={() => void player.togglePlayPause()}
              onToggleFavorite={(trackId) => void player.toggleFavorite(trackId)}
              onRemoveCustomTrack={(trackId) => void player.removeCustomTrack(trackId)}
              onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)}
              onDismissError={player.clearAudioError}
            />

            <aside className="hidden lg:block sticky top-24">
              <NowPlayingPanel
                track={player.currentTrack}
                queue={player.orderedQueueTracks}
                isPlaying={player.isPlaying}
                currentTime={player.currentTime}
                duration={player.duration}
                volume={player.volume}
                isMuted={player.isMuted}
                isShuffled={player.isShuffled}
                repeatMode={player.repeatMode}
                variant="sidebar"
                onTogglePlayPause={() => void player.togglePlayPause()}
                onSeek={player.seek}
                onNext={player.skipNext}
                onPrevious={player.skipPrevious}
                onToggleShuffle={player.toggleShuffle}
                onCycleRepeat={player.cycleRepeatMode}
                onVolumeChange={player.setVolume}
                onToggleMute={player.toggleMute}
                onToggleFavorite={(id) => void player.toggleFavorite(id)}
                onPlayTrack={(id) => void player.playTrackById(id)}
              />
            </aside>
          </div>
        ) : activeView === 'now-playing' ? (
          <NowPlayingPanel
            track={player.currentTrack}
            queue={player.orderedQueueTracks}
            isPlaying={player.isPlaying}
            currentTime={player.currentTime}
            duration={player.duration}
            volume={player.volume}
            isMuted={player.isMuted}
            isShuffled={player.isShuffled}
            repeatMode={player.repeatMode}
            variant="full"
            onTogglePlayPause={() => void player.togglePlayPause()}
            onSeek={player.seek}
            onNext={player.skipNext}
            onPrevious={player.skipPrevious}
            onToggleShuffle={player.toggleShuffle}
            onCycleRepeat={player.cycleRepeatMode}
            onVolumeChange={player.setVolume}
            onToggleMute={player.toggleMute}
            onToggleFavorite={(id) => void player.toggleFavorite(id)}
            onPlayTrack={(id) => void player.playTrackById(id)}
          />
        ) : (
          <FlutterGuideView
            completedIds={player.completedChecklistIds}
            onToggleItem={player.toggleChecklistItem}
            onResetProgress={player.resetChecklistProgress}
            onNotify={(msg) => player.showToast(msg)}
          />
        )}
      </main>

      <PlayerDock
        track={player.currentTrack}
        activeView={activeView}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        isShuffled={player.isShuffled}
        repeatMode={player.repeatMode}
        onSelectView={setActiveView}
        onTogglePlayPause={() => void player.togglePlayPause()}
        onSeek={player.seek}
        onNext={player.skipNext}
        onPrevious={player.skipPrevious}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeatMode}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleFavorite={(id) => void player.toggleFavorite(id)}
      />

      <AddTrackModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddTrack={async (input) => {
          const added = await player.addCustomTrack(input);
          void player.playTrackById(added.id);
        }}
      />

      <FirebaseConnectModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
        onOpenGuide={() => setActiveView('guide')}
        onNotify={(msg) => player.showToast(msg)}
      />

      {/* Ephemeral toast notification */}
      {player.toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-28 md:bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-xs font-medium shadow-lg whitespace-nowrap ${
            player.toast.tone === 'error'
              ? 'bg-rose-700 text-white'
              : player.toast.tone === 'success'
                ? 'bg-teal-800 text-white'
                : 'bg-slate-900 text-white'
          }`}
        >
          {player.toast.message}
        </div>
      )}
    </div>
  );
}
