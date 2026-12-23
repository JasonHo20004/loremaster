/* global document, window */
import { DEMO_CASE, ROMAN, SIGILS } from './case-data.js'
import { crestSvg } from './crests.js'
import {
  GUESSES_PER_LEVEL,
  MAX_LEVEL,
  TIERS,
  elapsedMs,
  giveUp,
  guess,
  isTerminal,
  reveal,
  scoreOf,
  sealedAttempt,
  start,
} from './rules.js'

const LOSS_SEAL = `<svg viewBox="0 0 120 116" aria-hidden="true" focusable="false">
<circle cx="60" cy="58" r="40" fill="#3a0d16" stroke="#e84057" stroke-width="2"/>
<circle cx="60" cy="58" r="30" fill="none" stroke="#e84057" stroke-opacity=".5" stroke-dasharray="2 5"/>
<path d="M60 18 56 34l8 10-9 14 7 12-4 22" fill="none" stroke="#010a13" stroke-width="4"/>
<path d="M60 18 56 34l8 10-9 14 7 12-4 22" fill="none" stroke="#ffb3be" stroke-width="1.2"/>
</svg>`

/** @param {number} ms */
function formatClock(ms) {
  const total = Math.floor(ms / 1000)
  const minutes = String(Math.floor(total / 60)).padStart(2, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

/** @param {number} ms */
function formatDuration(ms) {
  const total = Math.max(1, Math.round(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return minutes > 0 ? `${minutes} phút ${seconds} giây` : `${seconds} giây`
}

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function suspectName(id) {
  return DEMO_CASE.suspects.find((s) => s.id === id)?.name ?? id
}

/** Wires the playable demo inside the given [data-demo] root. */
export function mountDemo(root) {
  const q = (selector) => root.querySelector(selector)
  const ui = {
    level: q('[data-stat="level"]'),
    wrongLevel: q('[data-stat="wrong-level"]'),
    wrongTotal: q('[data-stat="wrong-total"]'),
    clock: q('[data-stat="clock"]'),
    levelPips: q('[data-pips="level"]'),
    wrongPips: q('[data-pips="wrong"]'),
    briefing: q('[data-briefing]'),
    dossierTitle: q('.dossier-title'),
    evidence: q('[data-evidence]'),
    suspects: q('[data-suspects]'),
    log: q('[data-log]'),
    gate: q('[data-gate]'),
    result: q('[data-result]'),
    resultCrest: q('[data-result-crest]'),
    resultTitle: q('[data-result-title]'),
    resultSub: q('[data-result-sub]'),
    resultScore: q('[data-result-score]'),
    accuse: q('[data-action="accuse"]'),
    reveal: q('[data-action="reveal"]'),
    giveUp: q('[data-action="give-up"]'),
    start: q('[data-action="start"]'),
    restartInline: q('[data-restart-inline]'),
  }

  let attempt = sealedAttempt()
  let selectedId = null
  let openedCount = 0
  let resultDismissed = false
  let ticker = 0
  let evidenceKey = ''

  ui.briefing.textContent = DEMO_CASE.briefing
  ui.levelPips.replaceChildren(
    ...Array.from({ length: MAX_LEVEL }, () => el('i')),
  )
  ui.wrongPips.replaceChildren(
    ...Array.from({ length: GUESSES_PER_LEVEL }, () => el('i')),
  )

  const suspectButtons = new Map(
    DEMO_CASE.suspects.map((suspect) => {
      const item = el('li')
      const button = el('button', 'suspect')
      button.type = 'button'
      button.setAttribute('aria-pressed', 'false')
      const sigil = el('span', 'suspect-sigil')
      sigil.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${SIGILS[suspect.sigil]}</svg>`
      button.append(
        sigil,
        el('span', 'suspect-name', suspect.name),
        el('span', 'suspect-role', suspect.role),
      )
      button.addEventListener('click', () => {
        selectedId = selectedId === suspect.id ? null : suspect.id
        render()
      })
      item.append(button)
      ui.suspects.append(item)
      return [suspect.id, button]
    }),
  )

  /** Only ever receives strings built from the static case data above. */
  function say(html) {
    ui.log.innerHTML = html
  }

  function renderStats(now) {
    const exhausted = attempt.status === 'EXHAUSTED'
    const wrongShown = exhausted ? GUESSES_PER_LEVEL : attempt.wrongAtLevel
    ui.level.textContent = String(attempt.level)
    ui.wrongLevel.textContent = String(wrongShown)
    ui.wrongTotal.textContent = String(attempt.wrongTotal)
    ui.clock.textContent = formatClock(elapsedMs(attempt, now))
    ui.levelPips.querySelectorAll('i').forEach((pip, i) => {
      pip.classList.toggle('is-on', i < attempt.level)
    })
    ui.wrongPips.querySelectorAll('i').forEach((pip, i) => {
      pip.classList.toggle('is-on', i < wrongShown)
    })
  }

  /** Rebuilds the list only when what it shows changes, not on every click. */
  function renderEvidence() {
    const unsealed = isTerminal(attempt)
    const visible = unsealed ? MAX_LEVEL : attempt.level
    const key = `${visible}:${unsealed}`
    if (key === evidenceKey) return
    const items = DEMO_CASE.evidence.map((entry, i) => {
      const open = i < visible
      const item = el('li', `evidence ${open ? 'is-open' : 'is-locked'}`)
      if (open && i >= openedCount) item.classList.add('is-fresh')
      const body = el('div', 'evidence-body')
      body.append(
        el(
          'p',
          'evidence-text',
          open ? entry.text : `Đang niêm phong. Mở ở tầng ${ROMAN[i]}.`,
        ),
      )
      if (unsealed) body.append(el('p', 'evidence-explain', entry.explanation))
      item.append(el('span', 'evidence-seal', ROMAN[i]), body)
      return item
    })
    ui.evidence.replaceChildren(...items)
    openedCount = visible
    evidenceKey = key
  }

  function renderSuspects() {
    const active = attempt.status === 'ACTIVE'
    const terminal = isTerminal(attempt)
    suspectButtons.forEach((button, id) => {
      const wrong = attempt.wrongIds.includes(id)
      button.disabled = !active
      button.setAttribute('aria-pressed', String(active && selectedId === id))
      button.classList.toggle('is-wrong', wrong)
      button.classList.toggle(
        'is-answer',
        terminal && id === DEMO_CASE.answerId,
      )
      const stamp = button.querySelector('.suspect-stamp')
      if (wrong && !stamp)
        button.append(el('span', 'suspect-stamp', 'Không phải'))
      if (!wrong && stamp) stamp.remove()
    })
  }

  function renderActions() {
    const active = attempt.status === 'ACTIVE'
    ui.accuse.disabled = !active || selectedId === null
    ui.accuse.textContent =
      active && selectedId
        ? `Buộc tội ${suspectName(selectedId)}`
        : 'Chọn một nghi phạm'
    ui.reveal.disabled = !active || attempt.level >= MAX_LEVEL
    ui.reveal.textContent =
      attempt.level < MAX_LEVEL
        ? `Mở bằng chứng ${ROMAN[attempt.level]}`
        : 'Đã mở hết bằng chứng'
    ui.giveUp.disabled = !active
    // A finished board swaps its play controls for a persistent restart.
    const terminal = isTerminal(attempt)
    ui.accuse.hidden = terminal
    ui.reveal.hidden = terminal
    ui.giveUp.hidden = terminal
    ui.restartInline.hidden = !(terminal && resultDismissed)
    ui.gate.classList.toggle('is-open', attempt.status !== 'SEALED')
  }

  /** Keeps keyboard focus on a live control when the focused one disables. */
  function focusSuspects() {
    const candidates = [...suspectButtons.entries()]
    const target =
      candidates.find(([id]) => !attempt.wrongIds.includes(id))?.[1] ??
      candidates[0]?.[1]
    target?.focus({ preventScroll: true })
  }

  function scoreRows() {
    const score = scoreOf(attempt)
    const tierLabel =
      attempt.level === 0
        ? 'Điểm tầng hồ sơ'
        : `Điểm tầng ${ROMAN[attempt.level - 1]}`
    return [
      [tierLabel, `+${score.tier}`],
      [`Trừ ${attempt.wrongTotal} lần sai`, `−${score.penalty}`],
      ['Thưởng tốc độ', `+${score.bonus}`],
      ['Tổng điểm', String(score.total)],
    ]
  }

  function renderResult() {
    const show = isTerminal(attempt) && !resultDismissed
    ui.result.hidden = !show
    if (!show) return
    const solved = attempt.status === 'SOLVED'
    const answer = suspectName(DEMO_CASE.answerId)
    const time = formatDuration(elapsedMs(attempt, attempt.endedAt ?? 0))
    ui.result.classList.toggle('is-loss', !solved)
    ui.resultCrest.innerHTML = solved ? crestSvg(attempt.level) : LOSS_SEAL
    ui.resultTitle.textContent = solved
      ? TIERS[attempt.level].rank
      : 'Hồ sơ khép lại'
    ui.resultSub.textContent = solved
      ? `Đã giải sau ${time}. Người cần tìm là ${answer}.`
      : attempt.status === 'GIVEN_UP'
        ? `Bạn đã bỏ cuộc. Người cần tìm là ${answer}.`
        : `Đã hết lượt đoán ở tầng cuối. Người cần tìm là ${answer}.`
    const rows = solved ? scoreRows() : [['Tổng điểm', '0']]
    ui.resultScore.replaceChildren(
      ...rows.flatMap(([label, value], i) => {
        const total = i === rows.length - 1
        return [
          el('dt', total ? 'is-total' : '', label),
          el('dd', total ? 'is-total' : '', value),
        ]
      }),
    )
  }

  function render() {
    renderStats(Date.now())
    renderEvidence()
    renderSuspects()
    renderActions()
    renderResult()
  }

  function startTicker() {
    window.clearInterval(ticker)
    ticker = window.setInterval(() => {
      if (attempt.status !== 'ACTIVE') {
        window.clearInterval(ticker)
        return
      }
      ui.clock.textContent = formatClock(elapsedMs(attempt, Date.now()))
    }, 250)
  }

  function finishIfTerminal() {
    if (!isTerminal(attempt)) return
    window.clearInterval(ticker)
    resultDismissed = false
    render()
    ui.resultTitle.setAttribute('tabindex', '-1')
    ui.resultTitle.focus({ preventScroll: true })
  }

  function onAccuse() {
    if (!selectedId) return
    const before = attempt
    const target = selectedId
    attempt = guess(attempt, target, DEMO_CASE.answerId, Date.now())
    selectedId = null
    if (attempt.status === 'ACTIVE') {
      const name = `<strong>${suspectName(target)}</strong> không phải người cần tìm.`
      const advanced = attempt.level > before.level
      say(
        advanced
          ? `${name} Sai ba lần, bằng chứng ${ROMAN[attempt.level - 1]} tự mở.`
          : `${name} Còn ${GUESSES_PER_LEVEL - attempt.wrongAtLevel} lượt ở tầng này.`,
      )
      render()
      focusSuspects()
      const button = suspectButtons.get(target)
      button?.classList.add('is-shaking')
      button?.addEventListener(
        'animationend',
        () => button.classList.remove('is-shaking'),
        { once: true },
      )
      return
    }
    say('')
    finishIfTerminal()
  }

  root.addEventListener('click', (event) => {
    const action = event.target
      .closest('[data-action]')
      ?.getAttribute('data-action')
    if (!action) return
    const now = Date.now()
    if (action === 'start') {
      attempt = start(attempt, now)
      openedCount = 0
      say(
        'Hồ sơ đã mở, đồng hồ bắt đầu chạy. Chọn một nghi phạm hoặc mở thêm bằng chứng.',
      )
      render()
      startTicker()
      suspectButtons.values().next().value?.focus({ preventScroll: true })
    } else if (action === 'accuse') {
      onAccuse()
    } else if (action === 'reveal') {
      attempt = reveal(attempt)
      say(
        `Bằng chứng ${ROMAN[attempt.level - 1]} đã mở. Lượt đoán còn lại của tầng trước bị bỏ.`,
      )
      render()
      if (ui.reveal.disabled) focusSuspects()
    } else if (action === 'give-up') {
      attempt = giveUp(attempt, now)
      finishIfTerminal()
    } else if (action === 'read-solution') {
      resultDismissed = true
      say(
        `Lời giải đã mở. Người cần tìm là <strong>${suspectName(DEMO_CASE.answerId)}</strong>.`,
      )
      render()
      ui.dossierTitle.setAttribute('tabindex', '-1')
      ui.dossierTitle.focus()
    } else if (action === 'restart') {
      attempt = sealedAttempt()
      selectedId = null
      openedCount = 0
      evidenceKey = ''
      resultDismissed = false
      say('')
      render()
      ui.start.focus({ preventScroll: true })
    }
  })

  render()
}
