// Small drawn pieces: interface icons and the wine jug that fills up over the day.
const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  path: icon('<path d="M2 19 9 6l4 7 2.5-4L22 19Z"/><path d="m6.8 10.200 2.200 1.500 1.900-1.600"/>'),
  letters: '<span class="ge" lang="ka" aria-hidden="true">აბ</span>',
  words: icon('<path d="M12 6.500C10 5 6.500 4.500 3 5v13.500c3.500-.5 7 0 9 1.500 2-1.500 5.500-2 9-1.500V5c-3.500-.5-7 0-9 1.500Zm0 0V20"/>'),
  awards: icon('<path d="M9 3h6M10 3v4C6.500 9 5 11.500 5 14.500 5 18.500 8 21 12 21s7-2.500 7-6.500C19 11.500 17.500 9 14 7V3M5.500 13h13"/>'),
  sound: icon('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
  close: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
  check: icon('<path d="m5 12.500 4.500 4.500L19 7"/>'),
  lock: icon('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>'),
  tip: icon('<path d="M9.500 18h5M10.500 21h3M12 3a6 6 0 0 0-3.500 10.900c.7.500 1 1.200 1 2.100h5c0-.9.300-1.600 1-2.100A6 6 0 0 0 12 3Z"/>'),
  sun: icon('<circle cx="12" cy="12" r="4.200" fill="currentColor"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>')
};
const JUG = 'M78 14h44l-4 30c30 14 50 42 50 78 0 40-26 66-46 76H78c-20-10-46-36-46-76 0-36 20-64 50-78Z';
let jugs = 0; // gradient and clip ids must be unique: hidden copies would break the visible one
function jug(share, from = share) {
  const id = ++jugs;
  const top = v => 196 - Math.min(1, Math.max(0, v)) * 146;
  return `<svg class="jug" viewBox="0 0 200 212" role="img" aria-label="${T('Кувшин на сегодня полон на', "Today's jug is full to")} ${Math.min(100, Math.round(share * 100))}%">
    <defs><clipPath id="jugclip${id}"><path d="${JUG}"/></clipPath><linearGradient id="clay${id}" x1="0" x2="1"><stop stop-color="#d98a55"/><stop offset=".55" stop-color="#b3603f"/><stop offset="1" stop-color="#7a3a35"/></linearGradient></defs>
    <path d="M80 34C40 34 22 62 34 100" fill="none" stroke="#9a5039" stroke-width="12" stroke-linecap="round"/><path d="${JUG}" fill="#33222a"/>
    <g clip-path="url(#jugclip${id})"><g class="wine" style="--from:${top(from) - top(share)}px"><path d="M0 ${top(share)}q25-9 50 0t50 0 50 0 50 0V420H0Z" fill="#8a2338"/><path d="M0 ${top(share)}q25-9 50 0t50 0 50 0 50 0" fill="none" stroke="#c4576a" stroke-width="4"/></g>
    <path d="M54 78c-14 20-16 50-6 78" fill="none" stroke="#f1e2c0" stroke-opacity=".35" stroke-width="9" stroke-linecap="round"/></g>
    <path d="${JUG}" fill="none" stroke="url(#clay${id})" stroke-width="11" stroke-linejoin="round"/><path d="M70 14h60" stroke="#e0a05e" stroke-width="13" stroke-linecap="round"/></svg>`;
}
