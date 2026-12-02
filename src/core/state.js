// Applies a change { put: { store: obj[] }, remove: { store: id[] } } to the in-memory state,
// returning a new state. The store uses it so state is current the moment an action returns,
// and the next action computes its change from up-to-date data.

const upsertAll = (list, objs) => {
  const byId = new Map(objs.map(o => [o.id, o]));
  const next = list.map(x => byId.get(x.id) ?? x);
  for (const o of objs) if (!list.some(x => x.id === o.id)) next.push(o);
  return next;
};
const without = (list, ids) => { const s = new Set(ids); return list.filter(x => !s.has(x.id)); };

export function applyChange(state, change) {
  let next = state;
  for (const [s, objs] of Object.entries(change.put ?? {})) next = { ...next, [s]: upsertAll(next[s], objs) };
  for (const [s, ids] of Object.entries(change.remove ?? {})) next = { ...next, [s]: without(next[s], ids) };
  return next;
}
