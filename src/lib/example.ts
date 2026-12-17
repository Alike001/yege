// Tolu is an EXAMPLE student, always labelled as one on screen.
// The topic shares are real (ALOC, 17 Dec 2026). Only Tolu's answers are invented; the real engine does the rest.
import type { Pool, Stat } from './types'

const pool = (subject: string, label: string, totalQuestions: number, min: number, max: number, t: [string, string, number, number][]): Pool => ({
  subject,
  label,
  totalQuestions,
  years: { min, max },
  topics: t.map(([name, l, pct, count]) => ({ name, label: l, pct, count })),
  questions: [],
  at: 0,
})

export const EXAMPLE_TARGET = 250
export const EXAMPLE_POOLS: Pool[] = [
  pool('english-language', 'English Language', 1798, 2000, 2022, [
      ['vocabulary', 'Vocabulary', 54.5, 980],
      ['grammar', 'Grammar', 15.1, 271],
      ['comprehension', 'Comprehension', 14.8, 266],
      ['oral-english', 'Oral English', 10.8, 195],
      ['prose', 'Prose', 3.8, 68],
  ]),
  pool('mathematics', 'Mathematics', 1262, 2000, 2026, [
      ['algebra', 'Algebra', 33, 417],
      ['geometry', 'Geometry', 21.1, 266],
      ['statistics', 'Statistics', 14.8, 187],
      ['number-theory', 'Number Theory', 13.1, 165],
      ['calculus', 'Calculus', 10.5, 133],
      ['trigonometry', 'Trigonometry', 3.2, 40],
      ['algebra-further', 'Algebra Further', 1.7, 22],
      ['further-topics', 'Further Topics', 1.7, 21],
  ]),
  pool('physics', 'Physics', 1067, 2004, 2026, [
      ['mechanics', 'Mechanics', 22.2, 237],
      ['electricity', 'Electricity', 20.8, 222],
      ['waves', 'Waves', 19.9, 212],
      ['heat', 'Heat', 17, 181],
      ['modern-physics', 'Modern Physics', 11, 117],
      ['measurement', 'Measurement', 6.7, 72],
      ['states-of-matter', 'States Of Matter', 1.7, 18],
  ]),
  pool('chemistry', 'Chemistry', 1184, 2001, 2026, [
      ['inorganic-chemistry', 'Inorganic Chemistry', 34, 403],
      ['organic-chemistry', 'Organic Chemistry', 19.5, 231],
      ['states-of-matter', 'States Of Matter', 10.8, 128],
      ['atomic-structure', 'Atomic Structure', 9.5, 112],
      ['energetics', 'Energetics', 9, 106],
      ['stoichiometry', 'Stoichiometry', 6.4, 76],
      ['environmental-chemistry', 'Environmental Chemistry', 3.6, 43],
      ['separation-and-purification', 'Separation And Purification', 3.3, 39],
      ['chemistry-and-industry', 'Chemistry And Industry', 1.3, 15],
      ['chemical-bonding', 'Chemical Bonding', 1.2, 14],
      ['nuclear-chemistry', 'Nuclear Chemistry', 1.1, 13],
  ]),
]
export const EXAMPLE_STATS: Record<string, Record<string, Stat>> = {
  'english-language': { vocabulary: { c: 3, n: 5 }, grammar: { c: 1, n: 3 }, comprehension: { c: 2, n: 3 } },
  mathematics: { algebra: { c: 2, n: 5 }, geometry: { c: 1, n: 3 }, statistics: { c: 2, n: 3 } },
  physics: { mechanics: { c: 1, n: 4 }, electricity: { c: 2, n: 4 }, waves: { c: 2, n: 3 } },
  chemistry: { 'inorganic-chemistry': { c: 1, n: 4 }, 'organic-chemistry': { c: 2, n: 3 }, stoichiometry: { c: 1, n: 2 } },
}
