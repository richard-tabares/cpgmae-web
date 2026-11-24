import type { TransparencySection } from '@cpgmae/contracts/mission'

export type TransparencyCoverage = {
  total: number
  covered: number
  empty: number
  notApplicable: number
  missingJustification: number
  percent: number
}

export function summarizeTransparency(
  sections: readonly TransparencySection[],
): TransparencyCoverage {
  const total = sections.length
  const notApplicable = sections.filter((section) => section.notApplicable).length
  const missingJustification = sections.filter(
    (section) =>
      section.notApplicable &&
      (section.justification === null || section.justification.trim().length === 0),
  ).length
  const empty = sections.filter(
    (section) => !section.notApplicable && section.itemCount === 0,
  ).length
  const covered = total - empty - missingJustification

  return {
    total,
    covered,
    empty,
    notApplicable,
    missingJustification,
    percent: total === 0 ? 0 : Math.round((Math.max(covered, 0) / total) * 100),
  }
}
