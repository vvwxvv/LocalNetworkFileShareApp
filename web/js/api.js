/**
 * api.js — Gallery Share
 * ──────────────────────
 * All server communication goes through this module.
 * Every function returns a Promise and throws on non-2xx status.
 */

const OPTS = { cache: 'no-store' };

async function _get(url) {
  const r = await fetch(url, OPTS);
  if (!r.ok) throw new Error(`GET ${url} → ${r.status}`);
  return r.json();
}

// ── File API ──────────────────────────────────────────────────────────────────

/** @returns {Promise<Array>} list of file objects */
export const getFiles = () => _get('/api/files');

/** @returns {Promise<Object>} { [relPath]: { count, last_ts } } */
export const getDownloadStatus = () => _get('/api/downloads');

/** @returns {Promise<Array>} list of peer objects */
export const getPeers = () => _get('/api/peers');

/** @returns {Promise<Array>} list of log rows */
export const getLog = () => _get('/api/log');

/**
 * Upload a single File object.
 * @param {File}     file
 * @param {Function} onProgress  (fraction: 0–1) => void
 * @param {boolean}  fromPeer    true when relaying from a peer node
 * @returns {Promise<{ok: boolean, path: string}>}
 */
export function uploadFile(file, onProgress, fromPeer = false) {
  return new Promise((resolve, reject) => {
    const fd  = new FormData();
    const xhr = new XMLHttpRequest();
    fd.append('file', file);

    const url = fromPeer ? '/upload?from_peer=1' : '/upload';
    xhr.open('POST', url);

    xhr.upload.onprogress = e => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload  = () => {
      try { resolve(JSON.parse(xhr.responseText)); }
      catch { reject(new Error('invalid JSON response')); }
    };
    xhr.onerror = () => reject(new Error('upload network error'));
    xhr.send(fd);
  });
}

/**
 * Build a download URL for a relative file path.
 * @param {string} relPath
 * @returns {string}
 */
export const downloadUrl = relPath => `/download/${relPath}`;