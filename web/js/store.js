/**
 * store.js — Gallery Share
 * ─────────────────────────
 * Single source of truth for all runtime state.
 * Mutate via the exported `store` object; UI reads from it.
 */

export const store = {
    /** @type {Array<{name,path,size,category,mtime}>} */
    files: [],
  
    /** @type {Object<string,{count:number,last_ts:number}>} */
    downloads: {},
  
    /** @type {Array<{node_id,ip,port,ws_port}>} */
    peers: [],
  
    /** @type {'all'|'images'|'designs'|'docs'} */
    currentFilter: 'all',
  
    /** @type {'files'|'log'} */
    currentPanel: 'files',
  
    /** @type {'newest'|'name'|'size'} */
    sortOrder: 'newest',
  };