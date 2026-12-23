/* global document */
/**
 * Original rank crests, one per evidence tier. Grandeur falls with the tier:
 * the briefing-only solve gets a crown, triple wings and an arcane gem; the
 * last-evidence solve gets a plain bronze shield.
 */

const METALS = Object.freeze([
  ['#f2fffd', '#8ff0e6', '#0b7f7a'],
  ['#fff4d8', '#e6cf98', '#94702e'],
  ['#f6e7c3', '#c8aa6e', '#6b5023'],
  ['#f4f7f9', '#aab6bf', '#525f68'],
  ['#f4d6b6', '#b4835a', '#5b3a1e'],
])

const WINGS = Object.freeze([
  'M37 50C27 45 18 38 10 28c4 14 13 24 26 31Z',
  'M36 61C23 60 12 55 3 45c8 16 20 24 34 25Z',
  'M38 71C27 73 16 72 7 66c9 12 21 16 33 13Z',
])

const SHIELD = 'M60 20 86 31v27c0 18-11 31-26 39-15-8-26-21-26-39V31Z'
const INNER = 'M60 28 79 36v22c0 13-8 23-19 29-11-6-19-16-19-29V36Z'
const CROWN = 'M45 22 49 8l7 8 4-12 4 12 7-8 4 14Z'

const EMBLEMS = Object.freeze([
  (id) =>
    `<path d="M60 40 71 56 60 73 49 56Z" fill="url(#${id}-gem)" stroke="#cdfafa" stroke-width="1.2" filter="url(#${id}-glow)"/>`,
  () =>
    '<path d="M49 52c4-.5 8 .8 11 3.5 3-2.7 7-4 11-3.5v15c-4-.5-8 .8-11 3.5-3-2.7-7-4-11-3.5Zm11 3.5v15" stroke="#f0e6d2" stroke-width="1.6" fill="none"/><path d="m60 40 3.5 5-3.5 5-3.5-5Z" fill="#0ac8b9"/>',
  () =>
    '<path d="M47 58q13-13 26 0-13 13-26 0Z" stroke="#f0e6d2" stroke-width="1.6" fill="none"/><circle cx="60" cy="58" r="4" fill="#0ac8b9"/>',
  () =>
    '<circle cx="57" cy="55" r="8" stroke="#f0e6d2" stroke-width="1.8" fill="none"/><path d="m63 61 7 7" stroke="#f0e6d2" stroke-width="2.4" stroke-linecap="round"/>',
  () =>
    '<path d="M60 47 68 58 60 69 52 58Z" stroke="#f0e6d2" stroke-width="1.6" fill="none"/>',
])

let serial = 0

/** @param {number} tier 0..4 @returns {string} SVG markup */
export function crestSvg(tier) {
  const level = Math.min(4, Math.max(0, tier))
  const id = `crest-${level}-${++serial}`
  const [light, mid, dark] = METALS[level]
  const wingCount = [3, 2, 1, 0, 0][level]
  const wings = WINGS.slice(0, wingCount)
    .map(
      (d) =>
        `<path d="${d}" fill="url(#${id}-metal)" stroke="${dark}" stroke-width="1"/>`,
    )
    .join('')
  const halo =
    level === 0
      ? `<circle cx="60" cy="58" r="54" fill="none" stroke="#0ac8b9" stroke-opacity=".35" stroke-dasharray="2 6"/><circle cx="60" cy="58" r="46" fill="url(#${id}-halo)"/>`
      : ''
  const crown =
    level <= 1
      ? `<path d="${CROWN}" fill="url(#${id}-metal)" stroke="${dark}" stroke-width="1"/>`
      : ''
  const spikes =
    level === 3
      ? `<path d="M34 40 24 34l6 12M86 40l10-6-6 12" fill="none" stroke="${mid}" stroke-width="2"/>`
      : ''

  return `<svg viewBox="0 0 120 116" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="${id}-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<radialGradient id="${id}-gem" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#e8fffd"/><stop offset=".5" stop-color="#0ac8b9"/><stop offset="1" stop-color="#05535a"/></radialGradient>
<radialGradient id="${id}-halo"><stop offset="0" stop-color="#0ac8b9" stop-opacity=".35"/><stop offset="1" stop-color="#0ac8b9" stop-opacity="0"/></radialGradient>
<filter id="${id}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
${halo}
<g>${wings}</g>
<g transform="translate(120 0) scale(-1 1)">${wings}</g>
${spikes}
${crown}
<path d="${SHIELD}" fill="url(#${id}-metal)" stroke="${dark}" stroke-width="1.4"/>
<path d="${INNER}" fill="#0a1a29" stroke="${light}" stroke-opacity=".7" stroke-width="1"/>
${EMBLEMS[level](id)}
<path d="M42 100 60 110 78 100" fill="none" stroke="${mid}" stroke-width="2" stroke-linecap="round"/>
</svg>`
}

/** Fills every [data-crest] placeholder in the document. */
export function renderCrests(root = document) {
  root.querySelectorAll('[data-crest]').forEach((node) => {
    node.innerHTML = crestSvg(Number(node.getAttribute('data-crest')))
  })
}
