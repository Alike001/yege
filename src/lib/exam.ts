// From JAMB's own site (jamb.gov.ng, checked 17 Dec 2026): UTME 2027 runs 15 to 26 March, registration closes 15 January.
export const EXAM_START = Date.parse('2027-03-15T00:00:00+01:00')
export const REG_CLOSES = Date.parse('2027-01-15T18:00:00+01:00')
export const daysToExam = (now = Date.now()) => Math.max(0, Math.ceil((EXAM_START - now) / 864e5))
export const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })
