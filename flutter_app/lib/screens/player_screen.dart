import 'package:flutter/material.dart';
import 'package:just_audio/just_audio.dart';

import '../models/song.dart';

String formatTime(Duration duration) {
  final minutes = duration.inMinutes.remainder(60).toString();
  final seconds = duration.inSeconds.remainder(60).toString().padLeft(2, '0');
  return '$minutes:$seconds';
}

class PlayerScreen extends StatelessWidget {
  final AudioPlayer player;
  final List<Song> songs;
  final int currentIndex;
  final bool isFavorite;
  final bool isShuffled;
  final LoopMode loopMode;
  final VoidCallback onTogglePlayPause;
  final VoidCallback onNext;
  final VoidCallback onPrevious;
  final VoidCallback onToggleShuffle;
  final VoidCallback onCycleRepeat;
  final VoidCallback onToggleFavorite;

  const PlayerScreen({
    super.key,
    required this.player,
    required this.songs,
    required this.currentIndex,
    required this.isFavorite,
    required this.isShuffled,
    required this.loopMode,
    required this.onTogglePlayPause,
    required this.onNext,
    required this.onPrevious,
    required this.onToggleShuffle,
    required this.onCycleRepeat,
    required this.onToggleFavorite,
  });

  @override
  Widget build(BuildContext context) {
    final song = songs[currentIndex];
    final repeatIcon =
        loopMode == LoopMode.one ? Icons.repeat_one : Icons.repeat;
    final repeatOn = loopMode != LoopMode.off;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: const Text('Now Playing', style: TextStyle(fontSize: 16)),
        centerTitle: true,
        actions: [
          IconButton(
            onPressed: onToggleFavorite,
            icon: Icon(
              isFavorite ? Icons.favorite : Icons.favorite_border,
              color: isFavorite ? const Color(0xFF0F766E) : Colors.black54,
            ),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            // Simple minimal cover placeholder
            Expanded(
              child: Center(
                child: AspectRatio(
                  aspectRatio: 1,
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: const Icon(
                      Icons.music_note_rounded,
                      size: 80,
                      color: Color(0xFF0F766E),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 24),

            // Song title & metadata
            Text(
              song.title,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w700,
                color: Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${song.artist} · ${song.album} · ${song.genre}',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 14, color: Color(0xFF64748B)),
            ),
            const SizedBox(height: 20),

            // Seek slider
            StreamBuilder<Duration>(
              stream: player.positionStream,
              builder: (context, snapshot) {
                final position = snapshot.data ?? Duration.zero;
                final total = player.duration ??
                    Duration(seconds: song.durationSeconds);
                final maxMs = total.inMilliseconds.clamp(1, 1 << 30).toDouble();
                final currentMs =
                    position.inMilliseconds.clamp(0, maxMs.toInt()).toDouble();

                return Column(
                  children: [
                    Slider(
                      value: currentMs,
                      max: maxMs,
                      activeColor: const Color(0xFF0F766E),
                      inactiveColor: const Color(0xFFE2E8F0),
                      onChanged: (value) {
                        player.seek(Duration(milliseconds: value.toInt()));
                      },
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(formatTime(position),
                              style: const TextStyle(fontSize: 12)),
                          Text(formatTime(total),
                              style: const TextStyle(fontSize: 12)),
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 16),

            // Playback controls: Shuffle, Previous, Play/Pause, Next, Repeat
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                IconButton(
                  tooltip: 'Shuffle',
                  onPressed: onToggleShuffle,
                  icon: Icon(
                    Icons.shuffle,
                    color:
                        isShuffled ? const Color(0xFF0F766E) : Colors.black54,
                  ),
                ),
                IconButton(
                  tooltip: 'Previous',
                  iconSize: 32,
                  onPressed: onPrevious,
                  icon: const Icon(Icons.skip_previous),
                ),
                StreamBuilder<PlayerState>(
                  stream: player.playerStateStream,
                  builder: (context, snapshot) {
                    final playing = snapshot.data?.playing ?? false;
                    return FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0F766E),
                        shape: const CircleBorder(),
                        padding: const EdgeInsets.all(16),
                      ),
                      onPressed: onTogglePlayPause,
                      child: Icon(
                        playing ? Icons.pause : Icons.play_arrow,
                        size: 32,
                        color: Colors.white,
                      ),
                    );
                  },
                ),
                IconButton(
                  tooltip: 'Next',
                  iconSize: 32,
                  onPressed: onNext,
                  icon: const Icon(Icons.skip_next),
                ),
                IconButton(
                  tooltip: 'Repeat',
                  onPressed: onCycleRepeat,
                  icon: Icon(
                    repeatIcon,
                    color: repeatOn ? const Color(0xFF0F766E) : Colors.black54,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }
}
