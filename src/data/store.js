// App-wide data state (adapted from Workout). Actions update state first (so rapid taps build on
// each other), then write to IndexedDB through one ordered queue. A failed write shows a banner
// and rejects to the caller; it never unmounts the screen you're on.
import { html, createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from '../../vendor/preact-htm.js';
import * as db from './db.js';
import * as L from '../core/logs.js';

const DataContext = createContext(null);
let queue = Promise.resolve();

const upsertAll = (list, objs) => {
  const byId = new Map(objs.map(o => [o.id, o]));
  const next = list.map(x => byId.get(x.id) ?? x);
  for (const o of objs) if (!list.some(x => x.id === o.id)) next.push(o);
  return next;
};
const without = (list, ids) => { const s = new Set(ids); return list.filter(x => !s.has(x.id)); };

async function loadAll() {
  const [items, logs, tags, settings] = await Promise.all([db.getAll('items'), db.getAll('logs'), db.getAll('tags'), db.getSettings()]);
  return { items, logs, tags, settings };
}

export function DataProvider({ children }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const ref = useRef(null); // latest data, for actions that compute a change from current state
  ref.current = data;

  useEffect(() => { loadAll().then(setData).catch(setLoadError); }, []);

  const write = useCallback((op) => {
    const p = queue.then(op);
    queue = p.then(() => setSaveError(null), (e) => setSaveError(e));
    return p;
  }, []);

  // Apply a change to state now and to IndexedDB in order. change: { put: {store: []}, remove: {store: []} }
  const commit = useCallback((change) => {
    setData(d => {
      let next = d;
      for (const [s, objs] of Object.entries(change.put ?? {})) next = { ...next, [s]: upsertAll(next[s], objs) };
      for (const [s, ids] of Object.entries(change.remove ?? {})) next = { ...next, [s]: without(next[s], ids) };
      return next;
    });
    return write(() => db.applyChange(change));
  }, [write]);

  const actions = useMemo(() => ({
    saveItem: async (item) => { await commit({ put: { items: [item] } }); return item; },
    deleteItem: async (id) => {
      const { remove } = L.deleteItem(id, ref.current.logs);
      await commit({ remove: { items: [id], logs: remove } });
    },
    saveTag: async (tag) => { await commit({ put: { tags: [tag] } }); return tag; },
    deleteTag: async (id) => {
      const { put } = L.deleteTag(id, ref.current.items);
      const filter = ref.current.settings.upNextFilter === id;
      if (filter) actions.saveSettings({ ...ref.current.settings, upNextFilter: null });
      await commit({ put: { items: put }, remove: { tags: [id] } });
    },
    // Logs "done" now (or at `at`); returns the logs written, for undo.
    done: async (itemId, at = new Date().toISOString()) => {
      const item = ref.current.items.find(i => i.id === itemId);
      if (!item) return [];
      const { add } = L.logDone(item, at, ref.current.items);
      await commit({ put: { logs: add } });
      return add;
    },
    undo: (added) => commit({ remove: { logs: L.undoIds(added) } }),
    deleteLog: (id) => commit({ remove: { logs: L.deleteLog(id, ref.current.logs).remove } }),
    redateLog: (id, at) => commit({ put: { logs: L.redateLog(id, at, ref.current.logs).put } }),
    saveSettings: async (s) => {
      setData(d => ({ ...d, settings: s }));
      await write(() => db.saveSettings(s));
      return s;
    },
    // Not optimistic: state only changes once the whole import has been written.
    replaceAll: async (next) => {
      await write(() => db.replaceAll(next));
      setData(await loadAll());
    },
  }), [commit, write]);

  const value = useMemo(() => {
    if (!data) return null;
    return {
      ...data,
      itemsById: Object.fromEntries(data.items.map(i => [i.id, i])),
      tagsById: Object.fromEntries(data.tags.map(t => [t.id, t])),
      actions,
    };
  }, [data, actions]);

  if (loadError) return html`<div class="screen"><h1 class="title">Couldn't open storage</h1><p class="muted">${String(loadError.message ?? loadError)}</p>
    <button class="btn primary" onClick=${() => location.reload()}>Reload</button></div>`;
  if (!value) return html`<div class="screen"><p class="muted">Loading…</p></div>`;
  return html`<${DataContext.Provider} value=${value}>
    ${saveError && html`<div class="save-error" role="alert">
      Couldn't save your last change. <button class="btn link" onClick=${() => location.reload()}>Reload</button>
    </div>`}
    ${children}
  <//>`;
}

export const useData = () => useContext(DataContext);
