import { FormEvent, useRef, useState } from 'react';
import { Link2, Upload, X } from 'lucide-react';
import { NewTrackInput } from '../types/music';

interface AddTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTrack: (input: NewTrackInput) => Promise<void>;
}

const GENRE_OPTIONS = ['Ambient', 'Lo-Fi', 'Acoustic', 'Electronic', 'Piano', 'Chillhop', 'Other'];

export function AddTrackModal({ isOpen, onClose, onAddTrack }: AddTrackModalProps) {
  const [mode, setMode] = useState<'local-file' | 'stream-url'>('local-file');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('Ambient');
  const [streamUrl, setStreamUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detectedDuration, setDetectedDuration] = useState(180);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  function resetForm() {
    setTitle('');
    setArtist('');
    setAlbum('');
    setGenre('Ambient');
    setStreamUrl('');
    setSelectedFile(null);
    setDetectedDuration(180);
    setError(null);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setSelectedFile(file);

    const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
    if (!title.trim() && baseName) {
      setTitle(baseName);
    }

    const tempUrl = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = tempUrl;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDetectedDuration(Math.round(probe.duration));
      }
      URL.revokeObjectURL(tempUrl);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(tempUrl);
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === 'local-file') {
      if (!selectedFile) {
        setError('Choose an audio file from your device first.');
        return;
      }
      const objectUrl = URL.createObjectURL(selectedFile);
      setSubmitting(true);
      try {
        await onAddTrack({
          title: title.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''),
          artist: artist.trim() || 'Local Recording',
          album: album.trim() || 'Device Library',
          genre,
          duration: detectedDuration,
          sourceType: 'local-file',
          streamUrl: objectUrl,
        });
        handleClose();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const trimmedUrl = streamUrl.trim();
    if (!trimmedUrl.startsWith('https://')) {
      setError('Enter a direct HTTPS audio URL (for security and mobile compatibility).');
      return;
    }
    if (!title.trim()) {
      setError('Enter a track title.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddTrack({
        title: title.trim(),
        artist: artist.trim() || 'Unknown Artist',
        album: album.trim() || 'Stream',
        genre,
        duration: detectedDuration,
        sourceType: 'stream-url',
        streamUrl: trimmedUrl,
      });
      handleClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-track-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="add-track-title" className="text-base font-bold text-slate-900">
            Add Track
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Source mode switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setMode('local-file');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                mode === 'local-file'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload size={14} />
              Local File
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('stream-url');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                mode === 'stream-url'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 size={14} />
              HTTPS Stream
            </button>
          </div>

          {mode === 'local-file' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/70 text-center cursor-pointer transition-colors"
              >
                <Upload size={20} className="mx-auto text-teal-700 mb-1.5" />
                <p className="text-sm font-medium text-slate-800 truncate">
                  {selectedFile ? selectedFile.name : 'Choose an MP3, WAV, M4A, or OGG file'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Plays directly on your device — never uploaded to paid storage.
                </p>
              </button>
            </div>
          ) : (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Audio URL (HTTPS)</span>
              <input
                type="url"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://example.com/audio/track.mp3"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Track title"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Artist</span>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Artist name"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Album</span>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Album or Single"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Genre</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-teal-700"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-4 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-medium cursor-pointer transition-colors"
            >
              {submitting ? 'Adding...' : 'Add to Library'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
