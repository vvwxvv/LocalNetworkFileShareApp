/**
 * upload.js — Gallery Share
 * ──────────────────────────
 * Handles drop-zone and file-input uploads.
 * Calls back with completion so the caller can refresh the grid.
 */

import { uploadFile } from './api.js';
import { toast } from './ui.js';

/**
 * Attach upload behaviour to the drop zone and file input.
 *
 * @param {{ onComplete: () => void }} opts
 */
export function setupUpload({ onComplete }) {
  const dz    = document.getElementById('drop-zone');
  const input = document.getElementById('file-input');
  const wrap  = document.getElementById('progress-wrap');
  const bar   = document.getElementById('progress-bar');

  // File input change
  input.addEventListener('change', e => {
    _upload(e.target.files, wrap, bar, onComplete);
    e.target.value = '';   // allow re-selecting the same file
  });

  // Drag & drop
  dz.addEventListener('dragover',  e => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', ()  => dz.classList.remove('drag'));
  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.classList.remove('drag');
    _upload(e.dataTransfer.files, wrap, bar, onComplete);
  });
}

// ── Internal ──────────────────────────────────────────────────────────────────

async function _upload(fileList, wrap, bar, onComplete) {
  if (!fileList.length) return;

  wrap.style.display = 'block';
  bar.style.width    = '0%';

  for (let i = 0; i < fileList.length; i++) {
    const file     = fileList[i];
    const baseProgress = (i / fileList.length) * 85;

    try {
      const result = await uploadFile(file, fraction => {
        bar.style.width = (baseProgress + fraction * (85 / fileList.length)) + '%';
      });
      toast(result.ok ? `↑ ${file.name}` : `failed · ${file.name}`);
    } catch {
      toast(`error · ${file.name}`);
    }
  }

  bar.style.width = '100%';
  setTimeout(() => {
    wrap.style.display = 'none';
    bar.style.width    = '0%';
  }, 600);

  onComplete?.();
}