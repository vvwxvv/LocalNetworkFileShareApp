/**
 * notifications.js — Gallery Share
 * ──────────────────────────────────
 * Notification bell: tracks today's new files,
 * shows unread badge, renders dropdown panel.
 * Read-state is persisted in sessionStorage.
 */

import { downloadUrl } from './api.js';

// ── Constants ─────────────────────────────────────────────────────────────────

const SESSION_KEY = 'gallery_notif_read';

const EXT_ICON = {
  jpg: 'JPG', jpeg: 'JPG', png: 'PNG', gif: 'GIF', webp: 'WBP',
  psd: 'PSD', ai: 'AI', fig: 'FIG', pdf: 'PDF',
  docx: 'DOC', xlsx: 'XLS', pptx: 'PPT',
};

// ── State helpers ─────────────────────────────────────────────────────────────

function todayStartSec() {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  return d.getTime() / 1000;
}

function readSet() {
  try { return new Set(JSON.parse(sessionStorage.getItem(SESSION_KEY) || '[]')); }
  catch { return new Set(); }
}

function saveRead(set) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify([...set])); } catch {}
}

function todayFiles(allFiles) {
  const start = todayStartSec();
  return allFiles
    .filter(f => f.mtime >= start)
    .sort((a, b) => b.mtime - a.mtime);
}

// ── DOM helpers ───────────────────────────────────────────────────────────────

function buildRow(f, isUnread) {
  const ext  = f.name.split('.').pop().toLowerCase();
  const icon = EXT_ICON[ext] || ext.toUpperCase().slice(0, 3);
  const time = new Date(f.mtime * 1000).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const size = f.size > 1_048_576
    ? (f.size / 1_048_576).toFixed(1) + ' MB'
    : (f.size / 1024).toFixed(0) + ' KB';

  return `
  <div class="notif-item ${isUnread ? 'unread' : ''}">
    <div class="notif-icon">${icon}</div>
    <div class="notif-body">
      <div class="notif-name" title="${f.name}">${f.name}</div>
      <div class="notif-meta">${time} &nbsp;·&nbsp; ${size} &nbsp;·&nbsp; ${f.category}</div>
    </div>
    <a class="notif-dl" href="${downloadUrl(f.path)}"
       download="${f.name}" title="Download">↓</a>
  </div>`;
}

// ── Public class ──────────────────────────────────────────────────────────────

export class NotificationBell {
  /** @param {() => Array} getFiles  — function that returns current allFiles */
  constructor(getFiles) {
    this._getFiles = getFiles;
    this._open     = false;

    this._bell  = document.getElementById('bell-btn');
    this._badge = document.getElementById('bell-badge');
    this._panel = document.getElementById('notif-panel');
    this._list  = document.getElementById('notif-list');

    this._bell.addEventListener('click', e => {
      e.stopPropagation();
      this.toggle();
    });
    document.getElementById('notif-panel')
      .addEventListener('click', e => e.stopPropagation());
  }

  /** Call whenever allFiles changes. */
  refresh() {
    const read    = readSet();
    const todays  = todayFiles(this._getFiles());
    const unread  = todays.filter(f => !read.has(f.path));
    const count   = unread.length;

    this._badge.textContent = count > 9 ? '9+' : count;
    this._badge.classList.toggle('visible', count > 0);

    if (this._open) this._renderList();
  }

  /** Ring the bell for a new incoming file. */
  ring() {
    this._bell.classList.remove('ring');
    void this._bell.offsetWidth;       // force reflow to restart animation
    this._bell.classList.add('ring');
    setTimeout(() => this._bell.classList.remove('ring'), 700);
    this.refresh();
  }

  toggle() {
    this._open = !this._open;
    this._panel.classList.toggle('open', this._open);

    if (this._open) {
      this._markAllRead();
      this._renderList();
      setTimeout(() => document.addEventListener('click', this._onOutside, { once: true }), 0);
    }
  }

  close() {
    this._open = false;
    this._panel.classList.remove('open');
  }

  markAllRead() {
    this._markAllRead();
    this._renderList();
    this.refresh();
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _onOutside = () => this.close();

  _markAllRead() {
    const read = readSet();
    todayFiles(this._getFiles()).forEach(f => read.add(f.path));
    saveRead(read);
    this.refresh();
  }

  _renderList() {
    const read   = readSet();
    const todays = todayFiles(this._getFiles());

    if (!todays.length) {
      this._list.innerHTML = '<div class="notif-empty">no new files today</div>';
      return;
    }
    this._list.innerHTML = todays
      .map(f => buildRow(f, !read.has(f.path)))
      .join('');
  }
}