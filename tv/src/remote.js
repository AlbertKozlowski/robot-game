// Remote control: arrows move between buttons, OK presses, the pointer highlights.
const ARROWS = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] };
const BACK = 461;

const layer = () => document.querySelector('.modal') ?? document;
const buttons = () => [...layer().querySelectorAll('button:not(:disabled)')];
const center = (el) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

let last = null; // data-key of the focused button; the screen is rebuilt on every update

/** Puts the highlight back after a render, or on the screen's main button. */
export function restoreFocus() {
  const all = buttons();
  const el = all.find((b) => b.dataset.key === last) ?? all.find((b) => b.classList.contains('primary')) ?? all[0];
  el?.focus();
}

function moveFocus([dx, dy]) {
  const from = document.activeElement;
  const all = buttons();
  if (!all.includes(from)) return restoreFocus();
  const [x, y] = center(from);
  let best = null;
  let bestScore = Infinity;
  for (const el of all) {
    const [ex, ey] = center(el);
    const ahead = (ex - x) * dx + (ey - y) * dy;
    const aside = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
    if (el === from || ahead < 5) continue;
    if (ahead + aside * 2 < bestScore) [best, bestScore] = [el, ahead + aside * 2];
  }
  best?.focus();
}

export function listenToRemote(onBack) {
  addEventListener('keydown', (e) => {
    if (e.keyCode === BACK || e.key === 'Escape') {
      e.preventDefault();
      onBack();
    } else if (ARROWS[e.keyCode]) {
      e.preventDefault();
      moveFocus(ARROWS[e.keyCode]);
    }
  });
  addEventListener('focusin', (e) => { last = e.target.dataset?.key ?? last; });
  addEventListener('mouseover', (e) => e.target.closest?.('button:not(:disabled)')?.focus());
}
