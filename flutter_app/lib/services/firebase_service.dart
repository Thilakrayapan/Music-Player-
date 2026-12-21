import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../models/song.dart';

/// Simple service for reading songs and saving favorites in Firebase
/// (Spark free plan: uses Firestore only, no paid Cloud Storage).
class FirebaseService {
  // Change this to `true` after running `flutterfire configure`
  // and initializing Firebase in lib/main.dart.
  static const bool enabled = false;

  Future<List<Song>> loadSongs() async {
    if (!enabled) return sampleSongs;

    final snapshot =
        await FirebaseFirestore.instance.collection('songs').limit(50).get();

    if (snapshot.docs.isEmpty) return sampleSongs;

    return snapshot.docs
        .map((doc) => Song.fromFirestore(doc.id, doc.data()))
        .toList();
  }

  Future<Set<String>> loadFavoriteIds() async {
    if (!enabled) return {'1', '3'};

    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return {};

    final snapshot = await FirebaseFirestore.instance
        .collection('users')
        .doc(user.uid)
        .collection('favorites')
        .get();

    return snapshot.docs.map((doc) => doc.id).toSet();
  }

  Future<void> setFavorite(String songId, bool isFavorite) async {
    if (!enabled) return;

    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    final ref = FirebaseFirestore.instance
        .collection('users')
        .doc(user.uid)
        .collection('favorites')
        .doc(songId);

    if (isFavorite) {
      await ref.set({'savedAt': FieldValue.serverTimestamp()});
    } else {
      await ref.delete();
    }
  }
}
