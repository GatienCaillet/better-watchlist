// Helpers d'affichage partagés (auto-importés par Nuxt)

export const posterUrl = (path?: string | null, size = 'w342') => {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
}

// Titre d'un film du movie_cache dans la langue courante, sinon en anglais, sinon le titre original
// (les films importés n'ont souvent que le titre anglais en cache)
export const movieTitle = (movie: any, locale: string) => {
  if (!movie) return ''
  const titles = movie.localized_titles || {}
  return titles[locale.substring(0, 2)] || titles.en || movie.original_title || movie.title || ''
}

// Pays par défaut pour les plateformes VOD quand l'utilisateur n'est pas connecté
export const defaultRegion = (locale: string) => {
  const regions: Record<string, string> = { en: 'US', fr: 'FR', es: 'ES' }
  return regions[locale] || 'US'
}

// Code de langue de l'interface -> balise régionale utilisée par Intl
// (sinon "en" donnerait le format du navigateur, et "es"/"fr" un format générique)
const LOCALE_TAGS: Record<string, string> = { en: 'en-US', fr: 'fr-FR', es: 'es-ES' }
export const localeTag = (locale: string) => LOCALE_TAGS[locale.substring(0, 2)] || locale

// Une date "AAAA-MM-JJ" (sans heure) est lue à midi local pour ne pas glisser d'un jour selon le fuseau
const toDate = (date: string | Date) =>
  typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`) : new Date(date)

// Ex. fr : "3 déc. 2026" / "3 déc. 2026, 20:30" — en : "Dec 3, 2026" / "Dec 3, 2026, 8:30 PM"
export const formatDate = (date: string | Date, locale: string, withTime = false) => {
  return toDate(date).toLocaleString(localeTag(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {})
  })
}

// Date complète pour les événements : "samedi 5 décembre 2026 à 20:30" / "Saturday, December 5, 2026 at 8:30 PM"
export const formatLongDate = (date: string | Date, locale: string, withTime = true) => {
  return new Intl.DateTimeFormat(localeTag(locale), {
    dateStyle: 'full',
    ...(withTime ? { timeStyle: 'short' } : {})
  }).format(toDate(date))
}

// Heure seule ("20:30" / "8:30 PM")
export const formatTime = (date: string | Date, locale: string) => {
  return toDate(date).toLocaleTimeString(localeTag(locale), { hour: 'numeric', minute: '2-digit' })
}

// Heure si c'est aujourd'hui, sinon date courte + heure (messagerie)
export const formatMessageDate = (date: string | Date, locale: string) => {
  const value = toDate(date)
  const now = new Date()
  if (value.toDateString() === now.toDateString()) return formatTime(value, locale)
  return value.toLocaleString(localeTag(locale), {
    day: 'numeric',
    month: 'short',
    ...(value.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    hour: 'numeric',
    minute: '2-digit'
  })
}

// Durée écoulée dans la langue : "il y a 5 min" / "5 min ago" / "hace 5 min" ; au-delà d'une semaine, la date
export const formatRelative = (date: string | Date, locale: string) => {
  const diffSec = Math.round((toDate(date).getTime() - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(localeTag(locale), { numeric: 'auto', style: 'short' })
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(0, 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 7 * 86400) return rtf.format(Math.round(diffSec / 86400), 'day')
  return formatDate(date, locale)
}
