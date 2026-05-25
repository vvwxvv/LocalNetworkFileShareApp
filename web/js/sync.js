/**
 * sync.js — Gallery Share
 * ────────────────────────
 * Three-layer sync strategy:
 *   1. WebSocket push  — instant notification from server
 *   2. Change polling  — compares file fingerprint every 10 s,
 *                        only re-fetches if something changed
 *   3. Hard fallback   — full page reload after 5 min of WS silence
 *
 * Usage:
 *   import { startSync } from './sync.js';
 *   startSync({ getWsPort, onFilesChanged, onNewFile, onWsStatus });
 */

import { getFiles, getDownloadStatus } from './api.js';
import { setWsStatus, flashSyncIndicator } from './ui.js';

const POLL_MS         = 10_000;   // file-change poll interval
const HARD_FALLBACK_MS = 300_000; // page reload if WS silent this long
const WS_RETRY_MS     =   3_000;

// ── Fingerprint ───────────────────────────────────────────────────────────────

function fingerprint(files) {
  return files
    .slice()
    .sort((a, b) => a.path.localeCompare(b.path))
    .map(f => f.path + ':' + f.mtime)
    .join('|');
}

// ── Sync class ────────────────────────────────────────────────────────────────

export class SyncManager {
  /**
   * @param {{
   *   getWsPort:      () => number,
   *   onFilesChanged: (files: Array, downloads: Object) => void,
   *   onNewFile:      (filename: string) => void,
   * }} opts
   */
  constructor(opts) {
    this._opts          = opts;
    this._lastFp        = '';
    this._lastWsActivity = Date.now();
    this._ws            = null;
  }

  start() {
    this._connectWS();
    setInterval(() => this._poll(),           POLL_MS);
    setInterval(() => this._hardFallback(),   60_000);
  }

  // ── WebSocket ───────────────────────────────────────────────────────────

  _connectWS() {
    const port = this._opts.getWsPort();
    const url  = `ws://${location.hostname}:${port}`;
    setWsStatus('connecting', 'connecting…');

    try {
      this._ws = new WebSocket(url);
    } catch {
      setWsStatus('error', 'ws error');
      setTimeout(() => this._connectWS(), WS_RETRY_MS);
      return;
    }

    this._ws.onopen = () => {
      this._lastWsActivity = Date.now();
      setWsStatus('connected', 'live');
    };

    this._ws.onmessage = async e => {
      this._lastWsActivity = Date.now();
      try {
        const d = JSON.parse(e.data);
        if (d.event === 'upload') {
          const [files, downloads] = await Promise.all([
            getFiles(), getDownloadStatus(),
          ]);
          this._lastFp = fingerprint(files);
          this._opts.onFilesChanged(files, downloads);
          this._opts.onNewFile(d.file);
        }
      } catch { /* ignore malformed messages */ }
    };

    this._ws.onerror = () => setWsStatus('error', 'ws error');

    this._ws.onclose = () => {
      setWsStatus('connecting', 'reconnecting…');
      setTimeout(() => this._connectWS(), WS_RETRY_MS);
    };
  }

  // ── Polling ─────────────────────────────────────────────────────────────

  async _poll() {
    try {
      const files = await getFiles();
      const fp    = fingerprint(files);
      if (fp !== this._lastFp) {
        this._lastFp = fp;
        const downloads = await getDownloadStatus();
        this._opts.onFilesChanged(files, downloads);
        flashSyncIndicator();
      }
    } catch { /* server unreachable — skip */ }
  }

  // ── Hard fallback ────────────────────────────────────────────────────────

  _hardFallback() {
    if (Date.now() - this._lastWsActivity > HARD_FALLBACK_MS) {
      console.log('[sync] WS silent for 5 min — reloading');
      location.reload();
    }
  }

  /** Called after a manual upload so fingerprint stays current. */
  updateFingerprint(files) {
    this._lastFp = fingerprint(files);
  }
}