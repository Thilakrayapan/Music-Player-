import 'package:flutter/material.dart';
import 'package:just_audio/just_audio.dart';

import '../models/song.dart';
import '../services/firebase_service.dart';
import 'player_screen.dart';

enum FilterBy { all, artist, album, genre }

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final AudioPlayer _player = AudioPlayer();
  final FirebaseService _firebase = FirebaseService();
  final TextEditingController _searchController = TextEditingController();

  List<Song> _allSongs = [];
  List<Song> _activeQueue = [];
  Set<String> _favoriteIds = {};

  bool _loading = true;
  int _currentIndex = 0;
  bool _isShuffled = false;
  LoopMode _loopMode = LoopMode.all;
  FilterBy _filterBy = FilterBy.all;
  String _selectedValue = 'All';

  @override
  void initState() {
    super.initState();
    _initData();

    _player.currentIndexStream.listen((index) {
      if (index != null && index < _activeQueue.length && mounted) {
        setState(() => _currentIndex = index);
      }
    });
  }

  Future<void> _initData() async {
    final songs = await _firebase.loadSongs();
    final favorites = await _firebase.loadFavoriteIds();
    if (!mounted) return;
    setState(() {
      _allSongs = songs;
      _favoriteIds = favorites;
      _loading = false;
    });
  }

  List<String> get _filterValues {
    if (_filterBy == FilterBy.all) return const [];
    final values = _allSongs.map((song) {
      switch (_filterBy) {
        case FilterBy.artist:
          return song.artist;
        case FilterBy.album:
          return song.album;
        case FilterBy.genre:
          return song.genre;
        case FilterBy.all:
          return '';
      }
    }).toSet().toList()
      ..sort();
    return ['All', ...values];
  }

  List<Song> get _filteredSongs {
    final query = _searchController.text.trim().toLowerCase();
    return _allSongs.where((song) {
      if (_filterBy != FilterBy.all && _selectedValue != 'All') {
        final matchesFilter = (_filterBy == FilterBy.artist &&
                song.artist == _selectedValue) ||
            (_filterBy == FilterBy.album && song.album == _selectedValue) ||
            (_filterBy == FilterBy.genre && song.genre == _selectedValue);
        if (!matchesFilter) return false;
      }

      if (query.isEmpty) return true;
      return song.title.toLowerCase().contains(query) ||
          song.artist.toLowerCase().contains(query) ||
          song.album.toLowerCase().contains(query) ||
          song.genre.toLowerCase().contains(query);
    }).toList();
  }

  Future<void> _playFromList(List<Song> list, int index) async {
    setState(() {
      _activeQueue = List<Song>.from(list);
      _currentIndex = index;
    });

    final sources = list.map((song) {
      if (song.audioPath.startsWith('https://') ||
          song.audioPath.startsWith('http://')) {
        return AudioSource.uri(Uri.parse(song.audioPath));
      }
      return AudioSource.asset(song.audioPath);
    }).toList();

    try {
      await _player.setAudioSource(
        ConcatenatingAudioSource(children: sources),
        initialIndex: index,
      );
      await _player.setShuffleModeEnabled(_isShuffled);
      await _player.setLoopMode(_loopMode);
      await _player.play();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Could not play "${list[index].title}". Add the MP3 file to assets/audio/ or use an https:// link.',
          ),
        ),
      );
    }
  }

  Future<void> _togglePlayPause() async {
    if (_player.playing) {
      await _player.pause();
    } else {
      await _player.play();
    }
  }

  Future<void> _skipNext() async {
    if (_player.hasNext) {
      await _player.seekToNext();
    } else if (_activeQueue.isNotEmpty) {
      await _player.seek(Duration.zero, index: 0);
    }
  }

  Future<void> _skipPrevious() async {
    if (_player.position.inSeconds > 4) {
      await _player.seek(Duration.zero);
    } else if (_player.hasPrevious) {
      await _player.seekToPrevious();
    }
  }

  Future<void> _toggleShuffle() async {
    final next = !_isShuffled;
    setState(() => _isShuffled = next);
    if (next) await _player.shuffle();
    await _player.setShuffleModeEnabled(next);
  }

  Future<void> _cycleRepeat() async {
    final next = _loopMode == LoopMode.off
        ? LoopMode.all
        : _loopMode == LoopMode.all
            ? LoopMode.one
            : LoopMode.off;
    setState(() => _loopMode = next);
    await _player.setLoopMode(next);
  }

  Future<void> _toggleFavorite(String songId) async {
    final isNowFavorite = !_favoriteIds.contains(songId);
    setState(() {
      if (isNowFavorite) {
        _favoriteIds.add(songId);
      } else {
        _favoriteIds.remove(songId);
      }
    });
    await _firebase.setFavorite(songId, isNowFavorite);
  }

  void _openPlayerScreen() {
    if (_activeQueue.isEmpty) return;
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => StatefulBuilder(
          builder: (context, setModalState) {
            final song = _activeQueue[_currentIndex];
            return PlayerScreen(
              player: _player,
              songs: _activeQueue,
              currentIndex: _currentIndex,
              isFavorite: _favoriteIds.contains(song.id),
              isShuffled: _isShuffled,
              loopMode: _loopMode,
              onTogglePlayPause: _togglePlayPause,
              onNext: () async {
                await _skipNext();
                setModalState(() {});
              },
              onPrevious: () async {
                await _skipPrevious();
                setModalState(() {});
              },
              onToggleShuffle: () async {
                await _toggleShuffle();
                setModalState(() {});
              },
              onCycleRepeat: () async {
                await _cycleRepeat();
                setModalState(() {});
              },
              onToggleFavorite: () async {
                await _toggleFavorite(song.id);
                setModalState(() {});
              },
            );
          },
        ),
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    _player.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final songs = _filteredSongs;
    final currentSong =
        _activeQueue.isNotEmpty ? _activeQueue[_currentIndex] : null;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: const Text(
          'Cadence',
          style: TextStyle(fontWeight: FontWeight.w700),
        ),
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(height: 1, color: Color(0xFFE2E8F0)),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                // Search bar & filter chips
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TextField(
                        controller: _searchController,
                        onChanged: (_) => setState(() {}),
                        decoration: InputDecoration(
                          hintText: 'Search artist, album, or genre...',
                          prefixIcon: const Icon(Icons.search),
                          filled: true,
                          fillColor: const Color(0xFFF8FAFC),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide:
                                const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide:
                                const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        children: FilterBy.values.map((type) {
                          final selected = _filterBy == type;
                          final label = type.name[0].toUpperCase() +
                              type.name.substring(1);
                          return ChoiceChip(
                            label: Text(label),
                            selected: selected,
                            selectedColor: const Color(0xFFF0FDFA),
                            onSelected: (_) => setState(() {
                              _filterBy = type;
                              _selectedValue = 'All';
                            }),
                          );
                        }).toList(),
                      ),
                      if (_filterValues.length > 1) ...[
                        const SizedBox(height: 8),
                        SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            children: _filterValues.map((val) {
                              final selected = _selectedValue == val;
                              return Padding(
                                padding: const EdgeInsets.only(right: 6),
                                child: ActionChip(
                                  label: Text(val),
                                  backgroundColor: selected
                                      ? const Color(0xFF0F172A)
                                      : Colors.white,
                                  labelStyle: TextStyle(
                                    fontSize: 12,
                                    color: selected
                                        ? Colors.white
                                        : const Color(0xFF475569),
                                  ),
                                  onPressed: () =>
                                      setState(() => _selectedValue = val),
                                ),
                              );
                            }).toList(),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),

                // Song list
                Expanded(
                  child: songs.isEmpty
                      ? const Center(
                          child: Text(
                            'No matching songs found.',
                            style: TextStyle(color: Color(0xFF64748B)),
                          ),
                        )
                      : ListView.separated(
                          itemCount: songs.length,
                          separatorBuilder: (_, __) => const Divider(
                            height: 1,
                            color: Color(0xFFF1F5F9),
                          ),
                          itemBuilder: (context, index) {
                            final song = songs[index];
                            final isPlayingThis = currentSong?.id == song.id;
                            final isFav = _favoriteIds.contains(song.id);

                            return ListTile(
                              selected: isPlayingThis,
                              selectedTileColor: const Color(0xFFF0FDFA),
                              title: Text(
                                song.title,
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: isPlayingThis
                                      ? const Color(0xFF0F766E)
                                      : const Color(0xFF0F172A),
                                ),
                              ),
                              subtitle: Text(
                                '${song.artist} · ${song.album} · ${song.genre}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              trailing: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    formatTime(
                                      Duration(seconds: song.durationSeconds),
                                    ),
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: Color(0xFF64748B),
                                    ),
                                  ),
                                  IconButton(
                                    icon: Icon(
                                      isFav
                                          ? Icons.favorite
                                          : Icons.favorite_border,
                                      size: 20,
                                      color: isFav
                                          ? const Color(0xFF0F766E)
                                          : Colors.black38,
                                    ),
                                    onPressed: () => _toggleFavorite(song.id),
                                  ),
                                ],
                              ),
                              onTap: () => _playFromList(songs, index),
                            );
                          },
                        ),
                ),
              ],
            ),

      // Simple mini-player bar at bottom
      bottomNavigationBar: currentSong == null
          ? null
          : Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: SafeArea(
                top: false,
                child: Row(
                  children: [
                    Expanded(
                      child: InkWell(
                        onTap: _openPlayerScreen,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              currentSong.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              currentSong.artist,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    StreamBuilder<PlayerState>(
                      stream: _player.playerStateStream,
                      builder: (context, snapshot) {
                        final playing = snapshot.data?.playing ?? false;
                        return IconButton(
                          icon: Icon(
                            playing ? Icons.pause : Icons.play_arrow,
                            color: const Color(0xFF0F766E),
                          ),
                          onPressed: _togglePlayPause,
                        );
                      },
                    ),
                    IconButton(
                      icon: const Icon(Icons.skip_next),
                      onPressed: _skipNext,
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
