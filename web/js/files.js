/**
 * files.js — Gallery Share
 * ─────────────────────────
 * File grid rendering and download helper.
 * Pure render functions — no fetch calls, no side effects.
 */

import { downloadUrl } from './api.js';

// ── Constants ─────────────────────────────────────────────────────────────────

const EXT_ICON = {
  jpg: 'JPG', jpeg: 'JPG', png: 'PNG', gif: 'GIF', webp: 'WBP', tiff: 'TIF',
  psd: 'PSD', ai: 'AI·', fig: 'FIG', sketch: 'SKT', xd: 'XD·',
  pdf: 'PDF', docx: 'DOC', xlsx: 'XLS', pptx: 'PPT',
};

const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatSize(bytes) {
  return bytes > 1_048_576
    ? (bytes / 1_048_576).toFixed(1) + ' MB'
    : (bytes / 1024).toFixed(0) + ' KB';
}

function formatDate(mtime) {
  return new Date(mtime * 1000).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short',
  });
}

function sortFiles(files, order) {
  const copy = [...files];
  if (order === 'newest') return copy.sort((a, b) => b.mtime - a.mtime);
  if (order === 'name')   return copy.sort((a, b) => a.name.localeCompare(b.name));
  if (order === 'size')   return copy.sort((a, b) => b.size - a.size);
  return copy;
}

// ── Download status badge ─────────────────────────────────────────────────────

/**
 * Returns HTML for the download-status badge on a file card.
 * @param {string} path
 * @param {Object} downloads  — store.downloads
 */
function dlStatusBadge(path, downloads) {
  const info = downloads[path];
  if (!info) {
    return `<span class="dl-status never" title="Never downloaded">○ not downloaded</span>`;
  }
  const last = new Date(info.last_ts * 1000).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short',
  });
  return `<span class="dl-status done" title="Last downloaded ${last}">↓ ${info.count}×</span>`;
}

// ── Card builder ──────────────────────────────────────────────────────────────

function buildCard(f, downloads) {
  const ext    = f.name.split('.').pop().toLowerCase();
  const icon   = EXT_ICON[ext] || ext.toUpperCase().slice(0, 3);
  const isImg  = IMAGE_EXTS.has(ext);
  const size   = formatSize(f.size);
  const date   = formatDate(f.mtime);
  const badge  = dlStatusBadge(f.path, downloads);

  const thumb = isImg
    ? `<img src="/thumb/${f.path}"
           onerror="this.parentNode.innerHTML='<span class=file-thumb-icon>${icon}</span>'"
           loading="lazy">`
    : `<span class="file-thumb-icon">${icon}</span>`;

  return `
  <div class="file-card">
    <div class="file-thumb">${thumb}</div>
    <div class="file-info">
      <div class="file-name" title="${f.name}">${f.name}</div>
      <div class="file-meta">
        <span>${size}</span>
        <span>${date}</span>
      </div>
      <div class="file-footer">
        <span class="file-tag">${f.category}</span>
        ${badge}
      </div>
    </div>
    <button class="dl-btn"
            onclick="triggerDownload('${f.path}','${f.name}')">↓ download</button>
  </div>`;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Render the file grid.
 * @param {Array}  files
 * @param {string} filter    — 'all' | category name
 * @param {string} sortOrder — 'newest' | 'name' | 'size'
 * @param {Object} downloads — store.downloads
 */
export function renderGrid(files, filter, sortOrder, downloads) {
  const grid = document.getElementById('file-grid');

  let visible = filter === 'all'
    ? files
    : files.filter(f => f.category === filter);

  visible = sortFiles(visible, sortOrder);

  document.getElementById('file-count').textContent =
    visible.length + ' file' + (visible.length !== 1 ? 's' : '');

  if (!visible.length) {
    grid.innerHTML = '<div class="empty">no files here yet</div>';
    return;
  }

  grid.innerHTML = visible.map(f => buildCard(f, downloads)).join('');
}

/**
 * Trigger a browser download for a file.
 * Exposed on window so inline onclick handlers can call it.
 */
export function triggerDownload(path, name) {
  const a = document.createElement('a');
  a.href     = downloadUrl(path);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}