// JAMB subjects with real past questions on ALOC (checked 2026-12-17; History, Civic and Insurance have none). English is compulsory.
export const ENGLISH = 'english-language'
export const SUBJECTS: { slug: string; label: string }[] = [
  { slug: 'mathematics', label: 'Mathematics' },
  { slug: 'physics', label: 'Physics' },
  { slug: 'chemistry', label: 'Chemistry' },
  { slug: 'biology', label: 'Biology' },
  { slug: 'economics', label: 'Economics' },
  { slug: 'government', label: 'Government' },
  { slug: 'literature-in-english', label: 'Literature' },
  { slug: 'commerce', label: 'Commerce' },
  { slug: 'accounting', label: 'Accounting' },
  { slug: 'geography', label: 'Geography' },
  { slug: 'crk', label: 'CRS' },
]
export const label = (slug: string) =>
  slug === ENGLISH ? 'English' : SUBJECTS.find((s) => s.slug === slug)?.label || slug

export const LANGS = [
  { id: 'en', label: 'English' },
  { id: 'pcm', label: 'Pidgin' },
  { id: 'yo', label: 'Yorùbá' },
  { id: 'ha', label: 'Hausa' },
  { id: 'ig', label: 'Igbo' },
] as const
