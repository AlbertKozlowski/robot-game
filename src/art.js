// Original artwork on a 96x96 grid. Classes: w = light panel, g = metal, a = amber,
// d = dark, n = line only, hi = highlight, sh = shade (both without outline).
const eyes = (x, y, gap, r = 4) => [x - gap / 2, x + gap / 2].map((cx) =>
  `<circle class="d" cx="${cx}" cy="${y}" r="${r}"/><circle class="hi" cx="${cx + 1.3}" cy="${y - 1.3}" r="1.200"/>`).join('');
const rivets = (...points) => points.map(([x, y]) => `<circle class="d" cx="${x}" cy="${y}" r="1.200"/>`).join('');
const wheel = (x, y, r) =>
  `<circle class="w" cx="${x}" cy="${y}" r="${r}"/><circle class="a" cx="${x}" cy="${y}" r="${r * 0.4}"/>`;

const I = {
  // Tracked crawler
  drive: `<path class="n" d="M22 34V16M16 16h12"/><path class="g" d="M23 53V32a8 8 0 0 1 8-8h25l17 17v12z"/><path class="w" d="M31 32h22l12 12v4H31z"/><path class="hi" d="M34 34h17l3 3H34z"/>${eyes(47, 41, 15)}
    <rect class="d" x="8" y="53" width="80" height="32" rx="16"/><rect class="g" x="13" y="58" width="70" height="22" rx="11"/>${wheel(26, 69, 8)}${wheel(48, 69, 8)}${wheel(70, 69, 8)}<path class="n" d="M20 53v-3M34 53v-3M48 53v-3M62 53v-3M76 53v-3"/>`,
  // Muscular power cell
  power: `<path class="n" d="M27 50l-15-7 3-15M69 50l15-7-3-15"/><circle class="g" cx="15" cy="26" r="6"/><circle class="g" cx="81" cy="26" r="6"/><rect class="g" x="37" y="8" width="22" height="12" rx="3"/><rect class="w" x="26" y="18" width="44" height="68" rx="10"/><path class="sh" d="M60 20h2a8 8 0 0 1 8 8v48a8 8 0 0 1-8 8h-2z"/><path class="hi" d="M31 28q0-5 5-5v52q-5 0-5-5z"/><path class="g" d="M26 74h44v3a9 9 0 0 1-9 9H35a9 9 0 0 1-9-9z"/>${eyes(48, 33, 15)}<path class="n" d="M43 40q5 4 10 0"/><path class="a" d="M52 45L37 60h9l-4 13 17-17h-9z"/>`,
  // Curious lens with ear dishes
  sensors: `<path class="n" d="M48 20V7"/><circle class="a" cx="48" cy="7" r="4"/><path class="g" d="M20 28L8 38v16l12 10zM76 28l12 10v16L76 64z"/><path class="g" d="M38 70h20l7 17H31z"/><circle class="g" cx="48" cy="46" r="30"/><circle class="w" cx="48" cy="46" r="23"/><circle class="a" cx="48" cy="46" r="14"/><circle class="d" cx="49" cy="46" r="7.500"/><circle class="hi" cx="53" cy="41" r="4"/><path class="n" d="M27 33q21-19 42 0"/>${rivets([48, 72.5], [22, 46], [74, 46])}`,
  // Serious microchip
  cpu: `<path class="n" d="M31 18V8M42 18V8M54 18V8M65 18V8M31 88V78M42 88V78M54 88V78M65 88V78M18 31H8M18 42H8M18 54H8M18 65H8M88 31H78M88 42H78M88 54H78M88 65H78"/><rect class="g" x="17" y="17" width="62" height="62" rx="9"/><rect class="w" x="26" y="26" width="44" height="44" rx="6"/><path class="hi" d="M30 31h36v5H30z"/>${eyes(48, 46, 18, 4.5)}<path class="n" d="M33 38l8 2M63 38l-8 2M41 58h14"/><path class="a" d="M43 17h10v5H43z"/>${rivets([22, 22], [74, 22], [22, 74], [74, 74])}`,
  // Toolbox that can become anything
  uni: `<path class="g" d="M27 38V14l6-6 6 6v24z"/><path class="a" d="M54 38l4-28h8l-3 28z"/><path class="n" d="M72 38c10-7 10-18 2-24"/><path class="w" d="M13 43h70l-5 43H18z"/><path class="sh" d="M70 43h13l-5 43H66z"/><path class="a" d="M8 34h80v13H8z"/><path class="hi" d="M12 37h70v2.500H12z"/><rect class="g" x="40" y="39" width="16" height="13" rx="3"/>${eyes(48, 63, 22, 4.5)}<path class="n" d="M41 72q7 6 14 0"/>`,
  // Angry spark
  fault: `<path class="a" d="M48 4l9 17 18-9-3 20 20 4-14 13 13 15-20 2 2 20-17-9-9 15-9-15-17 9 2-20-20-2 13-15L2 36l20-4-3-20 18 9z"/><path class="hi" d="M47 13l6 14-10 1zM17 40l9-3 1 7z"/><path class="n" d="M30 36l12 7M66 36l-12 7M33 65l6-6 6 6 6-6 6 6 6-6"/>${eyes(48, 49, 18, 4.5)}`,
  // Riveted plate and spanner
  patch: `<rect class="g" x="11" y="13" width="62" height="62" rx="10"/><path class="hi" d="M20 18h42v4H20z"/><path class="n" d="M22 34h22M22 44h14"/>${rivets([19, 21], [65, 21], [19, 67])}<path class="w" d="M86 46a16 16 0 0 1-21 15L43 85a8 8 0 0 1-12-11l24-23a16 16 0 0 1 20-20L64 42l2 9 9 2z"/><circle class="d" cx="37.500" cy="79" r="2.500"/>`,
  magnet: `<path class="a" d="M18 30v20a30 30 0 0 0 60 0V30H59v20a11 11 0 0 1-22 0V30z"/><path class="hi" d="M23 34h4v16q1 12 9 19-13-6-13-19z"/><path class="g" d="M18 13h19v17H18zM59 13h19v17H59z"/><path class="n" d="M48 6v11M42 24h12M8 14l-4-4M88 14l4-4M7 24H2M89 24h5"/>`,
  surge: `<path class="n" d="M23 50C23 10 73 10 73 46M64 38l9 10 9-10"/><rect class="w" x="7" y="50" width="32" height="34" rx="7"/><rect class="w" x="57" y="50" width="32" height="34" rx="7"/><path class="hi" d="M12 54h22v3H12zM62 54h22v3H62z"/>${eyes(23, 64, 13, 3)}${eyes(73, 64, 13, 3)}<path class="n" d="M18 73q5 4 10 0M68 76q5-5 10 0"/><path class="a" d="M53 6L36 26h11l-5 16 19-21H50z"/>`,
  scrapyard: `<path class="g" d="M6 86l15-28 17 5 12-19 17 17 10-4 14 29z"/><path class="sh" d="M50 44l17 17 10-4 14 29H62z"/>${wheel(33, 74, 9)}<path class="n" d="M56 76l14-8M48 5v14"/><path class="a" d="M32 19h32v9l-7 12-4-3 3-8H40l3 8-4 3-7-12z"/><path class="hi" d="M36 21h22v3H36z"/>`,
  storm: `<path class="n" d="M23 68l-6 14M76 68l-6 14"/><path class="w" d="M26 60a17 17 0 0 1 1-35 23 23 0 0 1 42-3 19 19 0 0 1 2 38z"/><path class="hi" d="M31 28q7-13 20-13-11 5-15 15z"/>${eyes(48, 42, 20, 4)}<path class="n" d="M32 33l10 4M64 33l-10 4M43 52q5-4 10 0"/><path class="a" d="M53 55L38 73h11l-5 18 20-24H52z"/>`,
  turbo: `<path class="a" d="M29 61Q14 66 9 88q22-5 27-20z"/><path class="g" d="M34 40L14 46 9 60l20-3zM56 62l-6 20-14 5 3-20z"/><path class="w" d="M27 56C34 27 56 10 88 8c-2 32-19 54-48 61z"/><path class="hi" d="M37 48c7-17 21-28 38-33-15 8-26 19-32 35z"/><circle class="g" cx="62" cy="34" r="11"/><circle class="a" cx="62" cy="34" r="6"/>`,
};

function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup;
  return t.content.firstChild;
}

export const icon = (name) =>
  svg(`<svg viewBox="0 0 96 96" class="icon icon-${name}" aria-hidden="true">${I[name]}</svg>`);

const TEETH = Array.from({ length: 8 }, (_, i) =>
  `<rect x="10" y="1" width="4" height="6" rx="1" transform="rotate(${i * 45} 12 12)"/>`).join('');

/** The small cogwheel that marks every robot part. */
export const gear = () => svg(`<svg viewBox="0 0 24 24" class="gear" aria-hidden="true">${TEETH}
  <path fill-rule="evenodd" d="M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>`);

/** Shadow of an unbuilt robot; the parts are mounted on top of it. */
export const silhouette = () => svg(`<svg viewBox="0 0 360 296" class="silhouette" aria-hidden="true">
  <ellipse class="ground" cx="160" cy="288" rx="118" ry="7"/>
  <path d="M157 9V2h6v7M142 88h36v14h-36zM126 190h68v18h-68z"/>
  <path d="M64 118H42a14 14 0 0 0-14 14v44h18v-34a6 6 0 0 1 6-6h12z"/>
  <path d="M26 174h22l8 14-6 18-8-3 3-12-8-7-8 7 3 12-8 3-6-18z"/>
  <path d="M256 118h32a14 14 0 0 0 14-14v-4h18v8a28 28 0 0 1-28 28h-36z"/>
  <rect x="110" y="8" width="100" height="86" rx="24"/>
  <rect x="98" y="36" width="14" height="30" rx="5"/><rect x="208" y="36" width="14" height="30" rx="5"/>
  <rect x="62" y="96" width="196" height="100" rx="20"/>
  <rect x="76" y="202" width="168" height="88" rx="40"/>
  <rect x="264" y="28" width="94" height="94" rx="20"/>
</svg>`);

// Drawn as SVG because Windows does not display flag emojis.
const FLAGS = {
  en: `<path fill="#012169" d="M0 0h60v36H0z"/><path stroke="#fff" stroke-width="7" d="M0 0l60 36M60 0L0 36"/>
    <path stroke="#c8102e" stroke-width="2.500" d="M0 0l60 36M60 0L0 36"/><path stroke="#fff" stroke-width="12" d="M30 0v36M0 18h60"/>
    <path stroke="#c8102e" stroke-width="7" d="M30 0v36M0 18h60"/>`,
  pl: '<path fill="#fff" d="M0 0h60v18H0z"/><path fill="#dc143c" d="M0 18h60v18H0z"/>',
};
export const flag = (lang) => svg(`<svg viewBox="0 0 60 36" class="flag" aria-hidden="true">${FLAGS[lang]}</svg>`);
