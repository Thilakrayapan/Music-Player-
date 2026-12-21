import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { FIRESTORE_REPO_BLUEPRINT } from '../repositories/musicRepository';

interface FirebaseConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenGuide: () => void;
  onNotify: (msg: string) => void;
}

export function FirebaseConnectModal({
  isOpen,
  onClose,
  onOpenGuide,
  onNotify,
}: FirebaseConnectModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  async function copyBlueprint() {
    try {
      await navigator.clipboard.writeText(FIRESTORE_REPO_BLUEPRINT);
      setCopied(true);
      onNotify('Firestore repository snippet copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access blocked — select and copy manually');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebase-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="firebase-modal-title" className="text-base font-bold text-slate-900">
            Local Mode &amp; Firebase Spark Connection
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <p className="text-slate-600">
            Cadence currently runs via <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">LocalMusicRepository</code> so
            everything works offline immediately. Favorites, custom stream links, playback
            preferences, and checklist progress persist locally in your browser.
          </p>

          <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/70 space-y-1 text-xs text-teal-900">
            <p className="font-semibold">Firebase Spark (Free) Plan Ready</p>
            <p>
              To switch to live cloud sync without enabling billing, connect only{' '}
              <strong>Authentication (Google Sign-In)</strong> and{' '}
              <strong>Cloud Firestore</strong> for lightweight metadata. Leave Cloud Storage
              disabled and keep audio files local or linked over HTTPS.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
            <div className="flex items-center justify-between px-3 py-2 bg-slate-100 border-b border-slate-200">
              <span className="font-mono text-xs text-slate-700">
                FirestoreMusicRepository adapter
              </span>
              <button
                type="button"
                onClick={copyBlueprint}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-3.5 text-xs font-mono leading-relaxed text-slate-800 bg-white overflow-x-auto max-h-60">
              <code>{FIRESTORE_REPO_BLUEPRINT}</code>
            </pre>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGuide();
              }}
              className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer transition-colors"
            >
              Open Flutter &amp; Firebase Checklist
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
