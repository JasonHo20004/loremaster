/* global document, window, IntersectionObserver */
import { renderCrests } from './crests.js'
import { mountDemo } from './demo.js'
import { mountGallery } from './gallery.js'
import { mountMotes } from './motes.js'

const SCROLLED_AFTER_PX = 40

function trackTopbar() {
  const topbar = document.querySelector('[data-topbar]')
  if (!topbar) return
  let queued = false
  const update = () => {
    queued = false
    topbar.dataset.scrolled = String(window.scrollY > SCROLLED_AFTER_PX)
  }
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return
      queued = true
      window.requestAnimationFrame(update)
    },
    { passive: true },
  )
  update()
}

/** Marks the nav link of the section crossing the middle of the viewport. */
function trackSections() {
  const links = new Map(
    Array.from(document.querySelectorAll('.topbar-nav a')).map((link) => [
      link.getAttribute('href')?.slice(1),
      link,
    ]),
  )
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = links.get(entry.target.id)
        if (!link) return
        if (entry.isIntersecting) {
          links.forEach((other) => other.removeAttribute('aria-current'))
          link.setAttribute('aria-current', 'location')
        } else if (link.hasAttribute('aria-current')) {
          link.removeAttribute('aria-current')
        }
      })
    },
    { rootMargin: '-45% 0px -50% 0px' },
  )
  links.forEach((_, id) => {
    const section = id ? document.getElementById(id) : null
    if (section) observer.observe(section)
  })
}

/** One-shot reveals for the tier ladder and the roadmap rail. */
function revealOnce(selector) {
  const targets = document.querySelectorAll(selector)
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    },
    { threshold: 0.25 },
  )
  targets.forEach((target) => observer.observe(target))
}

function init() {
  renderCrests()
  trackTopbar()
  trackSections()
  revealOnce('[data-tiers], [data-track]')

  const demo = document.querySelector('[data-demo]')
  if (demo) mountDemo(demo)

  const gallery = document.querySelector('[data-gallery]')
  if (gallery) mountGallery(gallery)

  const motes = document.querySelector('[data-motes]')
  if (motes) mountMotes(motes)
}

init()
