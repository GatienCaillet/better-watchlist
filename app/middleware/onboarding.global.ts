// Première connexion : tant que l'accueil (pseudo, photo, plateformes, contacts) n'a pas été vu ou passé,
// on y renvoie l'utilisateur. Le drapeau "onboarded" est stocké dans les métadonnées du compte Supabase.
const EXEMPT_PAGES = ['/welcome', '/login', '/signup', '/forgot-password', '/reset-password', '/confirm']

export default defineNuxtRouteMiddleware((to) => {
  const user = useSupabaseUser()
  if (!user.value) return

  const metadata = (user.value as any).user_metadata || {}
  if (metadata.onboarded) return

  // Chemin sans le préfixe de langue (/fr/welcome -> /welcome)
  const path = to.path.replace(/^\/(en|fr|es)(?=\/|$)/, '') || '/'
  if (EXEMPT_PAGES.includes(path)) return

  const localePath = useLocalePath()
  return navigateTo({ path: localePath('/welcome'), query: path !== '/' ? { redirect: to.fullPath } : {} })
})
