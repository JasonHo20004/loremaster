import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const workflowPath = fileURLToPath(
  new URL('../../.github/workflows/pages.yml', import.meta.url),
)
const workflow = await readFile(workflowPath, 'utf8')

function jobBlock(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`)
  expect(start).toBeGreaterThan(-1)
  const rest = workflow.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[\w-]+:\n/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

describe('GitHub Pages workflow policy', () => {
  it('deploys only from main or a manual run, never from pull requests', () => {
    expect(workflow).toMatch(/^ {2}push:\r?\n {4}branches:\r?\n {6}- main$/m)
    expect(workflow).toMatch(/^ {2}workflow_dispatch:$/m)
    expect(workflow).not.toContain('pull_request')
  })

  it('keeps the default token read-only and scopes write access to deploy', () => {
    expect(workflow).toMatch(/^permissions:\r?\n {2}contents: read$/m)
    expect(jobBlock('build')).not.toMatch(/: write$/m)
    const deploy = jobBlock('deploy')
    expect(deploy).toMatch(/^ {6}pages: write$/m)
    expect(deploy).toMatch(/^ {6}id-token: write$/m)
    expect(workflow).not.toContain('secrets.')
  })

  it('pins every external action to an immutable commit', () => {
    const actionReferences = [...workflow.matchAll(/^\s+uses: (\S+)/gm)].map(
      ([, reference]) => reference,
    )
    expect(actionReferences.length).toBe(4)
    expect(actionReferences).toEqual(
      actionReferences.filter((reference) => /@[0-9a-f]{40}$/.test(reference)),
    )
  })

  it('publishes only the static site directory', () => {
    expect(workflow).toMatch(/^ {10}path: site$/m)
    expect(workflow).not.toMatch(/^\s+run:/m)
  })
})
