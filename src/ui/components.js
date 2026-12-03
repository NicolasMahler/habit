// Shared UI building blocks. Sheet and ScreenSwap come from Workout, unchanged in behaviour.
import { html, useState, useRef, useLayoutEffect, useEffect } from '../../vendor/preact-htm.js';

export const TABS = ['Up next', 'Habits', 'Chores', 'Tags', 'Settings'];

export function TabBar({ tab, onTab }) {
  return html`<nav class="tabbar">
    ${TABS.map(t => html`<button class=${t === tab ? 'on' : ''} aria-current=${t === tab ? 'page' : undefined} onClick=${() => onTab(t)}>${t}</button>`)}
  </nav>`;
}

const DATE_FMT = { weekday: 'long', day: 'numeric', month: 'long' };
export const todayEyebrow = () => new Date().toLocaleDateString('en-GB', DATE_FMT).toUpperCase();

// back: { label, onBack } for pages one level deep. action: a node for the top-right corner.
export const Header = ({ eyebrow, title, back, action, sub }) => html`<header class="top">
  ${(back || action) && html`<div class="top-row">
    ${back ? html`<button class="back" onClick=${back.onBack}>‹ ${back.label}</button>` : html`<span></span>`}
    ${action}
  </div>`}
  ${eyebrow && html`<div class="eyebrow">${eyebrow}</div>`}
  <h1>${title}</h1>
  ${sub && html`<div class="sub">${sub}</div>`}
</header>`;

// Pill chips. options: [{ value, label }]. value null = "All".
export const Chips = ({ options, value, onChange }) => html`<div class="chips" role="group">
  ${options.map(o => html`<button class="chip ${o.value === value ? 'on' : ''}" aria-pressed=${o.value === value}
    onClick=${() => onChange(o.value)}>${o.label}</button>`)}
</div>`;

// Segmented control. options: [{ value, label }].
export const Segmented = ({ options, value, onChange, disabled, label }) => html`<div class="seg ${disabled ? 'disabled' : ''}" role="group" aria-label=${label}>
  ${options.map(o => html`<button type="button" class=${o.value === value ? 'on' : ''} aria-pressed=${o.value === value}
    disabled=${disabled} onClick=${() => onChange(o.value)}>${o.label}</button>`)}
</div>`;

// A track filling towards "ready". progress: number|null (Infinity = never done → full).
export function RhythmBar({ progress }) {
  if (progress === null || progress === undefined) return null;
  const ready = progress >= 1;
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return html`<div class="bar ${ready ? 'ready' : ''}" aria-hidden="true"><i style=${`width:${pct}%`}></i></div>`;
}

// Round tick button. Plays a short "pop" when tapped.
export function Tick({ ready, onTick, label }) {
  const [pop, setPop] = useState(0);
  return html`<button class="tick ${ready ? 'ready' : ''} ${pop ? 'pop' : ''}" key=${pop} aria-label=${label}
    onClick=${(e) => { e.stopPropagation(); setPop(p => p + 1); onTick(); }}>
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>`;
}

// A drawn plus, so it sits dead centre in its circle (a typed "+" rides high in most fonts).
export const PlusIcon = ({ size = 16, stroke = 2.4 }) => html`<svg viewBox="0 0 16 16" width=${size} height=${size} aria-hidden="true">
  <path d="M8 2.5v11M2.5 8h11" fill="none" stroke="currentColor" stroke-width=${stroke} stroke-linecap="round"/></svg>`;

export const CountBoxes = ({ items }) => html`<div class="counts">
  ${items.map(c => html`<div><span>${c.n}</span><small>${c.label}</small></div>`)}
</div>`;

export function Button({ kind = 'primary', disabled, onClick, children, class: cls = '' }) {
  return html`<button class="btn ${kind} ${cls}" disabled=${disabled} onClick=${onClick}>${children}</button>`;
}

// --- Toast: one at a time, above the tab bar. showToast() works from anywhere.
let toastListener = null;
let toastSeq = 0;
export function showToast(text, { action, onAction, ms = 5000 } = {}) {
  toastListener?.({ id: ++toastSeq, text, action, onAction, ms });
}

export function Toast() {
  const [t, setT] = useState(null);
  useEffect(() => { toastListener = setT; return () => { toastListener = null; }; }, []);
  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => setT(cur => (cur?.id === t.id ? null : cur)), t.ms);
    return () => clearTimeout(timer);
  }, [t]);
  if (!t) return null;
  return html`<div class="toast" role="status" key=${t.id}>
    <span>${t.text}</span>
    ${t.action && html`<button class="toast-action" onClick=${() => { setT(null); t.onAction(); }}>${t.action}</button>`}
  </div>`;
}

// Bottom sheet. Slides up on open. On close it slides down a frozen copy of what it last
// showed (a DOM clone: no live data, no handlers, inert), then unmounts when the slide ends.
// Focus goes back to whatever opened it.
export function Sheet({ open, onClose, children, class: cls = '' }) {
  const [closing, setClosing] = useState(false);
  const wasOpen = useRef(open);
  const liveRef = useRef(null);
  const snapRef = useRef(null);
  const holderRef = useRef(null);
  const openerRef = useRef(null);

  if (!open && wasOpen.current && !snapRef.current && liveRef.current) snapRef.current = liveRef.current.cloneNode(true);
  if (open) snapRef.current = null;

  useLayoutEffect(() => {
    if (open && !wasOpen.current) openerRef.current = document.activeElement;
  }, [open]);
  useEffect(() => {
    const was = wasOpen.current;
    wasOpen.current = open;
    if (open) { setClosing(false); return; }
    if (!was) return;
    setClosing(true);
    const opener = openerRef.current;
    if (opener?.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    const t = setTimeout(() => setClosing(false), 400);
    return () => clearTimeout(t);
  }, [open]);

  const leaving = !open && (closing || wasOpen.current);
  useLayoutEffect(() => {
    const holder = holderRef.current, snap = snapRef.current;
    if (leaving && holder && snap && !holder.firstChild) holder.append(...snap.childNodes);
  });
  if (!open && !leaving) return null;
  return html`<div class="sheet-wrap ${leaving ? 'closing' : ''}" inert=${leaving}>
    <div class="dim" onClick=${open ? onClose : undefined}></div>
    ${leaving
      ? html`<div key="leaving" class="sheet ${cls}" ref=${holderRef} onAnimationEnd=${() => setClosing(false)}></div>`
      : html`<div key="live" class="sheet ${cls}" role="dialog" ref=${liveRef}>${children}</div>`}
  </div>`;
}

// Wraps a screen so that changing it animates: deeper slides in from the right, back from the
// left, same depth (tabs) fades. Nothing on first show. k identifies the screen.
export function ScreenSwap({ k, depth = 0, children }) {
  const shown = useRef(null);
  const prev = shown.current;
  const cls = !prev ? '' : prev.k === k ? prev.cls
    : depth > prev.depth ? 'nav-in' : depth < prev.depth ? 'nav-back' : 'nav-fade';
  useLayoutEffect(() => { if (!prev || prev.k !== k) shown.current = { k, depth, cls }; });
  return html`<div class="screen-swap ${cls}" key=${k}>${children}</div>`;
}

export const Empty = ({ children }) => html`<div class="empty">${children}</div>`;
