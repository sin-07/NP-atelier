const rawEnvUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '')

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')
  if (!trimmed) return 'https://www.npatelier.in'
  if (trimmed === 'https://npatelier.in' || trimmed === 'http://npatelier.in') {
    return 'https://www.npatelier.in'
  }
  return trimmed
}

export const SITE_URL = normalizeSiteUrl(rawEnvUrl)

export const SOCIAL_PROFILES = {
  instagram: 'https://www.instagram.com/atelier_np/',
  pinterest: 'https://www.pinterest.com/npatelierindia/',
  whatsapp: 'https://wa.me/919341297124',
}
