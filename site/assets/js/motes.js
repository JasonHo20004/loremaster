/* global document, window, IntersectionObserver, ResizeObserver */
/**
 * Drifting gold and arcane motes behind the hero. Runs only while the hero is
 * on screen and the tab is visible; draws one still frame for reduced motion.
 * Particles are mutated in place on purpose: allocating per frame at 60fps
 * would only feed the garbage collector.
 */
const GOLD = '230,207,152'
const TEAL = '10,200,185'
const MAX_MOTES = 90
const AREA_PER_MOTE = 16_000

export function mountMotes(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0
  let height = 0
  let motes = []
  let frameId = 0
  let onScreen = true

  const spawn = (anywhere) => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height + 12,
    r: 0.6 + Math.random() * 1.8,
    vy: 0.12 + Math.random() * 0.42,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: 0.003 + Math.random() * 0.009,
    alpha: 0.25 + Math.random() * 0.6,
    twinkle: Math.random() * Math.PI * 2,
    color: Math.random() < 0.28 ? TEAL : GOLD,
  })

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.round(
      Math.min(MAX_MOTES, (width * height) / AREA_PER_MOTE),
    )
    motes = Array.from({ length: count }, () => spawn(true))
    draw(false)
  }

  function draw(advance) {
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < motes.length; i += 1) {
      const m = motes[i]
      if (advance) {
        m.y -= m.vy
        m.sway += m.swaySpeed
        m.twinkle += 0.03
        if (m.y < -12) motes[i] = spawn(false)
      }
      const x = m.x + Math.sin(m.sway) * 14
      const fadeTop = Math.min(1, Math.max(0, m.y / (height * 0.3)))
      const a = m.alpha * (0.55 + 0.45 * Math.sin(m.twinkle)) * fadeTop
      ctx.fillStyle = `rgba(${m.color},${(a * 0.14).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(x, m.y, m.r * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = `rgba(${m.color},${a.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(x, m.y, m.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  function loop() {
    draw(true)
    frameId = window.requestAnimationFrame(loop)
  }

  function sync() {
    window.cancelAnimationFrame(frameId)
    frameId = 0
    if (onScreen && !document.hidden && !reduced.matches) {
      frameId = window.requestAnimationFrame(loop)
    } else {
      draw(false)
    }
  }

  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    sync()
  }).observe(canvas)
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', sync)
  resize()
  sync()
}
