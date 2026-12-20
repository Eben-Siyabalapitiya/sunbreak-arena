export const classes = [
  ["Assault rifles", [0, 11, 12]],
  ["SMGs", [1, 13, 14, 15]],
  ["Machine guns", [16]],
  ["Marksman", [2, 3, 17]],
  ["Shotguns", [10]],
  ["Pistols", [18]],
  ["Launchers", [4]],
  ["Shields", [9]],
  ["Knives", [5, 6, 7]],
  ["Axes", [8]],
];
export const melee = (i) => [5, 6, 7, 8].includes(i);
export const letters = "BGHIJKLMNOUXYZ".split("");
// New guns reuse the closest silhouette; the pistol gets its own.
const like = { 11: 0, 12: 0, 13: 1, 14: 1, 15: 1, 16: 10, 17: 3 };
export function slots(p) {
  let [a, b, c] = Array.isArray(p.slots) ? p.slots : [p.gear, 1, p.gear];
  const gun = (i) => [0, 1, 2, 3, 4, 9, 10].includes(i) || (i >= 11 && i <= 18);
  if (!gun(a)) a = 0;
  if (!gun(b) || a === b) b = a === 1 ? 0 : 1;
  return [a, b, melee(c) ? c : 5];
}
export function bindings(p) {
  const out = {};
  for (const i of classes.flatMap((c) => c[1])) {
    const key = p.hotkeys?.[i];
    if (letters.includes(key) && !Object.values(out).includes(key))
      out[i] = key;
  }
  return out;
}

// Compact silhouettes for the three inventory rows.
const icons = [
  "M1 8H14L19 5H43V8H58V11H36L38 19H31L28 12H22L19 19H14L16 12H9L1 16Z",
  "M5 7H18V4H34V7H48V12H33L35 20H29L27 12H23L20 18H15V11H10L5 15Z",
  "M1 9H14L20 6H27V4H22V1H38V4H32V6H42V8H60V12H33L34 18H27V13H20L18 18H13V12H10L1 17Z",
  "M0 7H20V5H26V3H21V1H40V4H32V6H46V8H60V10H43V12H32V17H26V12H20L17 19H12L15 11H6L0 16Z",
  "M1 4L6 6H24V3H30V6H55V4H59V15H55V13H30V18H26V13H21L19 20H14L16 13H7L1 16Z",
  "M5 9H22V5H25V8H55L46 14H25V17H22V13H5Z",
  "M5 8H22V5H25V8L57 11L25 14V17H22V14H5Z",
  "M5 8L12 6H27Q51 3 54 20Q43 12 28 13H5Z",
  "M5 10L41 6L42 3L52 2L54 15L42 19L40 11L5 15Z",
  "M20 2H40V13L30 21L20 13ZM24 6V9H36V6Z",
  "M0 7H9L14 5H38V7H57V11H51V14H32V12H21L18 19H13L15 12H9L0 17Z",
];
icons[18] = "M14 5H50V11H32L30 13H27L25 20H17L19 11H14Z";
export function icon(j) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 60 22"><path fill="currentColor" fill-rule="evenodd" d="' +
    icons[like[j] ?? j] +
    '"/></svg>'
  );
}
