import {patchCoordinates} from '@mattbusel/throng-review/coordinates'

// Check locations locally. This does not verify a finding's content.
export function validateReview(response: string, patch: string): void {
  let result: unknown
  try {
    result = JSON.parse(response)
  } catch {
    throw new Error('Expected a JSON review with a findings array')
  }
  if (!result || typeof result !== 'object' || !('findings' in result) || !Array.isArray(result.findings)) {
    throw new Error('Expected a JSON review with a findings array')
  }

  const locations = new Map<string, Set<number>>()
  for (const section of patch.split(/^diff --git /m).slice(1)) {
    const first = section.search(/^@@ /m)
    if (first < 0) continue
    const file = /^\+\+\+ b\/([^\t\r\n]+)/m.exec(section.slice(0, first))?.[1]
    if (!file) continue
    const lines = new Set<number>()
    for (const row of patchCoordinates(section.slice(first))) {
      if (row.type === 'added') lines.add(row.newLine)
    }
    locations.set(file, lines)
  }

  for (const item of result.findings as unknown[]) {
    if (
      !item ||
      typeof item !== 'object' ||
      !('path' in item) ||
      !('line' in item) ||
      typeof item.path !== 'string' ||
      typeof item.line !== 'number' ||
      !locations.get(item.path)?.has(item.line)
    ) {
      throw new Error('Review findings must reference added lines in review-diff')
    }
  }
}
