import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The workflow copies under `docs/workflows/` are not decoration: the GitHub App
 * that pushes this repository has no `workflows` permission, so
 * `.github/workflows/` can only be changed by a human. That makes the copy the
 * paste source, and makes drift between the copy and the live file a real bug:
 * this PR shipped with the README claiming CI ran lint, the live workflow not
 * running it, and the copy describing neither.
 *
 * The rules enforced here:
 *   1. The copy may be *ahead* of the live file (a pending paste) but never
 *      behind it — pasting it must never remove a step that runs today.
 *   2. The deploy copy is identical to its live file, because nothing is pending
 *      there.
 *   3. If the live CI does not run lint, the paste source must carry the lint job
 *      and say why it is pending. A documented gap is a task; an undocumented one
 *      is how the README came to be wrong.
 */
const ROOT = process.cwd()

function read(file: string): string {
  return readFileSync(path.join(ROOT, file), 'utf8')
}

/** Every `- run: <command>` in a workflow, as commands. */
function runSteps(yaml: string): string[] {
  return yaml
    .split('\n')
    .map((line) => line.match(/^\s*- run:\s*(.+?)\s*$/)?.[1])
    .filter((step): step is string => Boolean(step))
}

/** The workflow body below the explanatory header comment. */
function bodyWithoutHeader(file: string): string[] {
  const lines = read(file).split('\n')
  const firstRealLine = lines.findIndex((line) => line.trim() !== '' && !line.trim().startsWith('#'))
  return lines
    .slice(firstRealLine === -1 ? lines.length : firstRealLine)
    .filter((line) => line.trim() !== '')
}

describe('workflow copies', () => {
  const liveCi = read('.github/workflows/ci.yml')
  const copyCi = read('docs/workflows/ci.yml')

  it('never drops a step the live CI runs', () => {
    const missing = runSteps(liveCi).filter((step) => !runSteps(copyCi).includes(step))
    expect(missing, 'the paste source is behind the live workflow').toEqual([])
  })

  it('keeps the deploy copy identical to its live file', () => {
    expect(bodyWithoutHeader('docs/workflows/deploy.yml')).toEqual(
      bodyWithoutHeader('.github/workflows/deploy.yml'),
    )
  })

  it('records the lint gate in the paste source, live or pending', () => {
    const liveRunsLint = runSteps(liveCi).includes('npm run lint')
    const copyRunsLint = runSteps(copyCi).includes('npm run lint')

    if (liveRunsLint) {
      // Pasted: the copy must not lose it.
      expect(copyRunsLint).toBe(true)
      return
    }

    // Not pasted: the copy must carry it and say why it is outstanding, so the
    // gap is a task in the repository rather than a sentence in a report.
    expect(copyRunsLint, 'lint is missing from both the live workflow and the paste source').toBe(
      true,
    )
    expect(copyCi).toContain('no `workflows` permission')
    expect(copyCi).toContain('cp docs/workflows/ci.yml .github/workflows/ci.yml')
  })
})
