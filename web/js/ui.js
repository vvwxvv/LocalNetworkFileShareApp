/**
 * ui.js — Gallery Share
 * ─────────────────────
 * Stateless UI helpers: toast, clock, panel switching, log rendering.
 * No direct server calls — receives data as arguments.
 */

// ── Toast ─────────────────────────────────────────────────────────────────────

/**
 * Show a brief toast notification.
 * @param {string} msg
 * @param {number} [duration=4000]
 */
export function toast(msg, duration = 4000) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-dot"></span><span>${msg}</span>`;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => el.remove(), duration);
  }
  
  // ── Clock ─────────────────────────────────────────────────────────────────────
  
  /** Start a live clock updating the given element. */
  export function startClock(elementId = 'topbar-time') {
    const el = document.getElementById(elementId);
    const tick = () => {
      el.textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
      setTimeout(tick, 1000);
    };
    tick();
  }
  
  /** Flash the clock green for 1.2 s (used when a file sync is detected). */
  export function flashSyncIndicator(elementId = 'topbar-time') {
    const el = document.getElementById(elementId);
    const prev = el.style.color;
    el.style.color = '#4caf50';
    setTimeout(() => { el.style.color = prev; }, 1200);
  }
  
  // ── WebSocket status ──────────────────────────────────────────────────────────
  
  /** @param {'connected'|'connecting'|'error'} state */
  export function setWsStatus(state, label) {
    document.getElementById('ws-dot').className  = 'ws-dot ' + state;
    document.getElementById('ws-label').textContent = label;
  }
  
  // ── Panel switching ───────────────────────────────────────────────────────────
  
  const PANEL_LABELS = {
    all:     'All files',
    images:  'Images',
    designs: 'Design files',
    docs:    'Documents',
    log:     'Activity log',
  };
  
  /**
   * Switch between the files panel and the log panel.
   * @param {'files'|'log'} panel
   * @param {string|null}   filter
   * @param {HTMLElement}   linkEl   — the nav item that was clicked
   * @param {import('./store.js').store} store
   * @param {{ renderGrid: Function, loadLog: Function }} callbacks
   */
  export function switchPanel(panel, filter, linkEl, store, callbacks) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    linkEl.classList.add('active');
  
    const pFiles = document.getElementById('panel-files');
    const pLog   = document.getElementById('panel-log');
  
    if (panel === 'log') {
      pFiles.classList.add('hidden');
      pLog.classList.add('active');
      document.getElementById('panel-heading').textContent = 'Activity log';
      callbacks.loadLog?.();
    } else {
      pFiles.classList.remove('hidden');
      pLog.classList.remove('active');
      store.currentFilter = filter || 'all';
      document.getElementById('panel-heading').textContent =
        PANEL_LABELS[store.currentFilter] || 'Files';
      callbacks.renderGrid?.();
    }
  }
  
  // ── Activity log ──────────────────────────────────────────────────────────────
  
  /**
   * Render the activity log table.
   * @param {Array} rows
   */
  export function renderLog(rows) {
    const tbody = document.getElementById('log-body');
    if (!rows.length) return;
    tbody.innerHTML = rows.map(row => {
      const t = new Date(row.ts * 1000).toLocaleString('en-GB', {
        hour12: false, day: '2-digit', month: 'short',
        hour: '2-digit', minute: '2-digit',
      });
      const fname = row.filepath.split(/[\\/]/).pop();
      return `<tr>
        <td>${t}</td>
        <td>${row.ip}</td>
        <td><span class="log-action ${row.action}">${row.action}</span></td>
        <td>${fname}</td>
      </tr>`;
    }).join('');
  }
  
  // ── Peers panel ───────────────────────────────────────────────────────────────
  
  /** @param {Array} peers */
  export function renderPeers(peers) {
    const el = document.getElementById('peers-list');
    el.innerHTML = peers.length
      ? peers.map(p => `
          <div class="peer-item">
            <span class="peer-dot"></span>
            <span>${p.node_id}<br>
              <span style="color:var(--gray-5);font-size:10px">${p.ip}:${p.port}</span>
            </span>
          </div>`).join('')
      : '<span class="no-peers">no peers found</span>';
  }