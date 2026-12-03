import { describe, expect, it } from 'vitest'

import {
  applyGuess,
  giveUp as domainGiveUp,
  revealEvidence,
  scoreSolvedAttempt,
  type ActiveAttempt,
  type AttemptSnapshot,
} from '../../packages/domain/src/index.js'
import * as demo from '../../site/assets/js/rules.js'

/*
 * The GitHub Pages demo re-implements the attempt engine in plain browser
 * JavaScript. These tests walk every reachable state and prove that the demo
 * agrees with the authoritative domain package on each transition and score.
 */

interface DemoAttempt {
  readonly status: string
  readonly level: number
  readonly wrongAtLevel: number
  readonly wrongTotal: number
  readonly startedAt: number | null
  readonly endedAt: number | null
  readonly wrongIds: readonly string[]
}

type Action = 'wrong' | 'right' | 'reveal' | 'give-up'
const ACTIONS: readonly Action[] = ['wrong', 'right', 'reveal', 'give-up']
const ANSWER = 'answer'

function project(attempt: DemoAttempt) {
  return {
    state: attempt.status,
    evidenceLevel: attempt.level,
    wrongGuessesAtLevel: attempt.wrongAtLevel,
    totalWrongGuesses: attempt.wrongTotal,
  }
}

function applyDemo(attempt: DemoAttempt, action: Action): DemoAttempt {
  if (action === 'wrong') return demo.guess(attempt, 'other', ANSWER, 1)
  if (action === 'right') return demo.guess(attempt, ANSWER, ANSWER, 1)
  if (action === 'reveal') return demo.reveal(attempt)
  return demo.giveUp(attempt, 1)
}

function applyDomain(attempt: AttemptSnapshot, action: Action) {
  if (action === 'wrong') return applyGuess(attempt, false).attempt
  if (action === 'right') return applyGuess(attempt, true).attempt
  if (action === 'reveal') return revealEvidence(attempt).attempt
  return domainGiveUp(attempt).attempt
}

function reachablePairs() {
  const startDemo = demo.start(demo.sealedAttempt(), 0) as DemoAttempt
  const startDomain: ActiveAttempt = {
    state: 'ACTIVE',
    evidenceLevel: 0,
    wrongGuessesAtLevel: 0,
    totalWrongGuesses: 0,
  }
  const queue: Array<[DemoAttempt, AttemptSnapshot]> = [
    [startDemo, startDomain],
  ]
  const seen = new Set<string>()
  const pairs: Array<[DemoAttempt, AttemptSnapshot]> = []
  while (queue.length > 0) {
    const pair = queue.shift()
    if (!pair) break
    const key = JSON.stringify(pair[1])
    if (seen.has(key)) continue
    seen.add(key)
    pairs.push(pair)
    if (pair[1].state !== 'ACTIVE') continue
    for (const action of ACTIONS) {
      queue.push([applyDemo(pair[0], action), applyDomain(pair[1], action)])
    }
  }
  return pairs
}

describe('GitHub Pages demo rules', () => {
  const pairs = reachablePairs()

  it('explores the whole active state space', () => {
    const active = pairs.filter(([, domain]) => domain.state === 'ACTIVE')
    expect(active.length).toBeGreaterThan(40)
    expect(pairs.some(([, domain]) => domain.state === 'EXHAUSTED')).toBe(true)
  })

  it('matches the domain engine on every reachable transition', () => {
    for (const [demoAttempt, domainAttempt] of pairs) {
      expect(project(demoAttempt)).toEqual(domainAttempt)
      for (const action of ACTIONS) {
        expect(project(applyDemo(demoAttempt, action))).toEqual(
          applyDomain(domainAttempt, action),
        )
      }
    }
  })

  it('scores every solved state exactly like the domain', () => {
    const elapsed = [
      0, 30_000, 30_001, 60_000, 60_001, 120_000, 120_001, 300_000, 300_001,
      9_000_000,
    ]
    for (const [demoAttempt, domainAttempt] of pairs) {
      if (domainAttempt.state !== 'SOLVED') continue
      for (const ms of elapsed) {
        const expected = scoreSolvedAttempt(domainAttempt, ms)
        const actual = demo.scoreOf({
          ...demoAttempt,
          startedAt: 0,
          endedAt: ms,
        })
        expect(actual).toEqual({
          tier: expected.tierScore,
          penalty: expected.wrongGuessPenalty,
          bonus: expected.timeBonus,
          total: expected.score,
        })
        expect(demo.TIERS[demoAttempt.level]?.rank).toBe(expected.rank)
      }
    }
  })

  it('gives failed attempts zero points', () => {
    for (const [demoAttempt] of pairs) {
      if (demoAttempt.status === 'SOLVED' || demoAttempt.status === 'ACTIVE') {
        continue
      }
      expect(demo.scoreOf(demoAttempt).total).toBe(0)
    }
  })

  it('does not start the clock until the case is opened', () => {
    const sealed = demo.sealedAttempt()
    expect(demo.guess(sealed, ANSWER, ANSWER, 5)).toBe(sealed)
    expect(demo.elapsedMs(sealed, 10_000)).toBe(0)
    expect(demo.elapsedMs(demo.start(sealed, 1_000), 4_000)).toBe(3_000)
  })
})
