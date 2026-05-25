/**
 * app.js — Gallery Share
 * ───────────────────────
 * Application entry point. Wires all modules together.
 * Imported as <script type="module"> — runs after DOM is ready.
 */

import { getFiles, getDownloadStatus, getPeers, getLog } from './api.js';
import { store }               from './store.js';
import { renderGrid, triggerDownload } from './files.js';
import { NotificationBell }   from './notifications.js';
import { SyncManager }         from './sync.js';
import { setupUpload }         from './upload.js';
import {
  toast, startClock, setWsStatus,
  switchPanel, renderLog, renderPeers,
} from './ui.js';

// ── Config injected by server ─────────────────────────────────────────────────
const CFG      = window.GALLERY_CONFIG || {};
const WS_PORT  = CFG.wsPort   || (parseInt(location.port || '8765') + 1);
const HTTP_PORT = CFG.httpPort || parseInt(location.port  || '8765');

// ── Expose triggerDownload for inline onclick handlers in files.js ────────────
window.triggerDownload = triggerDownload;

// ── Render helpers ────────────────────────────────────────────────────────────

function _renderGrid() {
  renderGrid(store.files, store.currentFilter, store.sortOrder, store.downloads);
}

async function _refreshFiles() {
  const [files, downloads] = await Promise.all([
    getFiles(), getDownloadStatus(),
  ]);
  store.files     = files;
  store.downloads = downloads;
  sync.updateFingerprint(files);
  _renderGrid();
  bell.refresh();
}

async function _refreshPeers() {
  store.peers = await getPeers();
  renderPeers(store.peers);
}

async function _loadLog() {
  const rows = await getLog();
  renderLog(rows);
}

// ── Sync manager ──────────────────────────────────────────────────────────────

const sync = new SyncManager({
  getWsPort: () => WS_PORT,
  onFilesChanged: (files, downloads) => {
    store.files     = files;
    store.downloads = downloads;
    _renderGrid();
    bell.refresh();
  },
  onNewFile: filename => {
    toast(`↑ ${filename} received`);
    bell.ring();
  },
});

// ── Notification bell ─────────────────────────────────────────────────────────

const bell = new NotificationBell(() => store.files);

// Expose for inline onclick in index.html
window.toggleNotifPanel = () => bell.toggle();
window.clearNotifs      = () => bell.markAllRead();

// ── Panel switching ───────────────────────────────────────────────────────────

// Expose for inline onclick in index.html nav links
window.switchPanel = (panel, filter, linkEl) =>
  switchPanel(panel, filter, linkEl, store, {
    renderGrid: _renderGrid,
    loadLog:    _loadLog,
  });

// ── Sort ──────────────────────────────────────────────────────────────────────

document.getElementById('sort-select').addEventListener('change', e => {
  store.sortOrder = e.target.value;
  _renderGrid();
});

// ── Node label ────────────────────────────────────────────────────────────────

document.getElementById('node-label').textContent =
  `${location.hostname}:${HTTP_PORT}`;

// ── Boot sequence ─────────────────────────────────────────────────────────────

(async () => {
  startClock('topbar-time');

  // Initial data load
  await _refreshFiles();
  await _refreshPeers();

  // Upload handler
  setupUpload({ onComplete: _refreshFiles });

  // Start WebSocket + polling sync
  sync.start();

  // Peer refresh loop
  setInterval(_refreshPeers, 8_000);
})();