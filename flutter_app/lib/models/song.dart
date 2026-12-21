class Song {
  final String id;
  final String title;
  final String artist;
  final String album;
  final String genre;
  final int durationSeconds;
  final String audioPath; // Local asset path OR https:// MP3 URL

  const Song({
    required this.id,
    required this.title,
    required this.artist,
    required this.album,
    required this.genre,
    required this.durationSeconds,
    required this.audioPath,
  });

  // Read a song document from Cloud Firestore
  factory Song.fromFirestore(String id, Map<String, dynamic> data) {
    return Song(
      id: id,
      title: (data['title'] as String?) ?? 'Untitled',
      artist: (data['artist'] as String?) ?? 'Unknown Artist',
      album: (data['album'] as String?) ?? 'Single',
      genre: (data['genre'] as String?) ?? 'General',
      durationSeconds: (data['durationSeconds'] as num?)?.toInt() ?? 0,
      audioPath: (data['audioPath'] as String?) ?? '',
    );
  }
}

// Local starter songs so the app works immediately before connecting Firebase.
// Put matching MP3 files inside assets/audio/, or replace with https:// links.
const List<Song> sampleSongs = [
  Song(
    id: '1',
    title: 'Morning Glass',
    artist: 'Elena Sato',
    album: 'Still Horizons',
    genre: 'Ambient',
    durationSeconds: 192,
    audioPath: 'assets/audio/morning_glass.mp3',
  ),
  Song(
    id: '2',
    title: 'Cedar Rain',
    artist: 'Tomas Lind',
    album: 'Quiet Rooms',
    genre: 'Lo-Fi',
    durationSeconds: 168,
    audioPath: 'assets/audio/cedar_rain.mp3',
  ),
  Song(
    id: '3',
    title: 'Coastal Drift',
    artist: 'Maren Solberg',
    album: 'Northwind',
    genre: 'Acoustic',
    durationSeconds: 204,
    audioPath: 'assets/audio/coastal_drift.mp3',
  ),
  Song(
    id: '4',
    title: 'Paper Lantern',
    artist: 'Kenji Mori',
    album: 'Night Transit',
    genre: 'Electronic',
    durationSeconds: 185,
    audioPath: 'assets/audio/paper_lantern.mp3',
  ),
];
