/**
 * Client-side mirror of the authoritative rules in
 * docs/architecture/game-rules.md. Every transition returns a new state; the
 * real game runs the same table server-side inside a database transaction.
 */

export const MAX_LEVEL = 4
export const GUESSES_PER_LEVEL = 3
export const WRONG_GUESS_PENALTY = 40
export const MAX_WRONG_GUESSES = (MAX_LEVEL + 1) * GUESSES_PER_LEVEL

/** Rank and tier score by evidence level e (0 = briefing only). */
export const TIERS = Object.freeze([
  Object.freeze({ rank: 'Cold Case Solve', score: 1200 }),
  Object.freeze({ rank: 'Loremaster', score: 1000 }),
  Object.freeze({ rank: 'Investigator', score: 750 }),
  Object.freeze({ rank: 'Detective', score: 500 }),
  Object.freeze({ rank: 'Case Closed', score: 250 }),
])

const TIME_BONUS = Object.freeze([
  Object.freeze({ withinMs: 30_000, bonus: 150 }),
  Object.freeze({ withinMs: 60_000, bonus: 100 }),
  Object.freeze({ withinMs: 120_000, bonus: 60 }),
  Object.freeze({ withinMs: 300_000, bonus: 25 }),
])

/**
 * @typedef {'SEALED'|'ACTIVE'|'SOLVED'|'GIVEN_UP'|'EXHAUSTED'} Status
 * @typedef {{ status: Status, level: number, wrongAtLevel: number,
 *   wrongTotal: number, startedAt: number|null, endedAt: number|null,
 *   wrongIds: readonly string[] }} Attempt
 */

/** @returns {Attempt} */
export function sealedAttempt() {
  return Object.freeze({
    status: 'SEALED',
    level: 0,
    wrongAtLevel: 0,
    wrongTotal: 0,
    startedAt: null,
    endedAt: null,
    wrongIds: Object.freeze([]),
  })
}

/** @param {Attempt} attempt @param {number} now @returns {Attempt} */
export function start(attempt, now) {
  if (attempt.status !== 'SEALED') return attempt
  return Object.freeze({ ...attempt, status: 'ACTIVE', startedAt: now })
}

/**
 * A wrong guess at the third opportunity of a level unlocks the next level;
 * at the last level it exhausts the attempt. Repeating a wrong entity still
 * consumes an opportunity, exactly like the server.
 * @param {Attempt} attempt @param {string} entityId @param {string} answerId
 * @param {number} now @returns {Attempt}
 */
export function guess(attempt, entityId, answerId, now) {
  if (attempt.status !== 'ACTIVE') return attempt
  if (entityId === answerId) {
    return Object.freeze({ ...attempt, status: 'SOLVED', endedAt: now })
  }
  const wrongIds = Object.freeze([...attempt.wrongIds, entityId])
  const wrongTotal = attempt.wrongTotal + 1
  if (attempt.wrongAtLevel < GUESSES_PER_LEVEL - 1) {
    return Object.freeze({
      ...attempt,
      wrongAtLevel: attempt.wrongAtLevel + 1,
      wrongTotal,
      wrongIds,
    })
  }
  if (attempt.level < MAX_LEVEL) {
    return Object.freeze({
      ...attempt,
      level: attempt.level + 1,
      wrongAtLevel: 0,
      wrongTotal,
      wrongIds,
    })
  }
  // The domain normalises every exhausted attempt to its maximum counters.
  return Object.freeze({
    ...attempt,
    status: 'EXHAUSTED',
    wrongTotal: MAX_WRONG_GUESSES,
    wrongIds,
    endedAt: now,
  })
}

/** Manual reveal discards the unused guesses of the current level. */
export function reveal(attempt) {
  if (attempt.status !== 'ACTIVE' || attempt.level >= MAX_LEVEL) return attempt
  return Object.freeze({
    ...attempt,
    level: attempt.level + 1,
    wrongAtLevel: 0,
  })
}

/** @param {Attempt} attempt @param {number} now @returns {Attempt} */
export function giveUp(attempt, now) {
  if (attempt.status !== 'ACTIVE') return attempt
  return Object.freeze({ ...attempt, status: 'GIVEN_UP', endedAt: now })
}

/** @param {Attempt} attempt @param {number} now */
export function elapsedMs(attempt, now) {
  if (attempt.startedAt === null) return 0
  return (attempt.endedAt ?? now) - attempt.startedAt
}

/** @param {number} ms */
export function timeBonus(ms) {
  return TIME_BONUS.find((step) => ms <= step.withinMs)?.bonus ?? 0
}

/**
 * Score breakdown for a finished attempt. Failed attempts score zero.
 * @param {Attempt} attempt
 */
export function scoreOf(attempt) {
  if (attempt.status !== 'SOLVED') {
    return Object.freeze({ tier: 0, penalty: 0, bonus: 0, total: 0 })
  }
  const tier = TIERS[attempt.level]?.score ?? 0
  const penalty = WRONG_GUESS_PENALTY * attempt.wrongTotal
  const bonus = timeBonus(elapsedMs(attempt, attempt.endedAt ?? 0))
  return Object.freeze({
    tier,
    penalty,
    bonus,
    total: Math.max(0, tier - penalty + bonus),
  })
}

export function isTerminal(attempt) {
  return attempt.status !== 'SEALED' && attempt.status !== 'ACTIVE'
}
