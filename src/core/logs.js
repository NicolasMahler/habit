// Pure log operations. Each returns the change to write ({ add } / { remove } / { put }) so the
// store can apply it in one transaction. Spec §5: a chore log feeds one habit log per linked
// habit; those move and disappear with their chore log, and are only changed through it.
import { uid } from './ids.js';

const makeLog = (itemId, at, fromLogId = null) => ({ id: uid(), itemId, at, fromLogId });

export function logDone(item, at, items) {
  const own = makeLog(item.id, at);
  if (item.kind !== 'chore') return { add: [own] };
  const tags = new Set(item.tagIds);
  const fed = items
    .filter(h => h.kind === 'habit' && h.linkTagId && tags.has(h.linkTagId))
    .map(h => makeLog(h.id, at, own.id));
  return { add: [own, ...fed] };
}

export const undoIds = (added) => added.map(l => l.id);

const fedBy = (logId, logs) => logs.filter(l => l.fromLogId === logId);

export function deleteLog(logId, logs) {
  return { remove: [logId, ...fedBy(logId, logs).map(l => l.id)] };
}

export function redateLog(logId, at, logs) {
  const log = logs.find(l => l.id === logId);
  if (!log) return { put: [] };
  return { put: [log, ...fedBy(logId, logs)].map(l => ({ ...l, at })) };
}

// The item's own logs only: habit logs it fed stay, so habit counts don't drop.
export function deleteItem(itemId, logs) {
  return { remove: logs.filter(l => l.itemId === itemId).map(l => l.id) };
}

export function deleteTag(tagId, items) {
  const put = [];
  for (const i of items) {
    if (!i.tagIds.includes(tagId) && i.linkTagId !== tagId) continue;
    put.push({ ...i, tagIds: i.tagIds.filter(t => t !== tagId), linkTagId: i.linkTagId === tagId ? null : i.linkTagId });
  }
  return { put };
}

export const canChangeKind = (itemId, logs) => !logs.some(l => l.itemId === itemId);

export const isFed = (log, logs) => !!log.fromLogId && logs.some(l => l.id === log.fromLogId);
