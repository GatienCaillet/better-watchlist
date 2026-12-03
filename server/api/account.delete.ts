import { serverSupabaseUser } from '#supabase/server'

// Suppression définitive du compte de l'utilisateur connecté.
// Supprimer la ligne auth.users efface en cascade le profil et toutes ses données
// (posts, critiques, interactions, follows, messages, listes, événements, notifications...) : cf. schema.sql.
// Les fichiers du Storage ne sont pas liés par clé étrangère : on les retire avant.
export default defineEventHandler(async (event) => {
  const claims = await serverSupabaseUser(event)
  const userId = claims?.sub
  if (!userId) {
    throw createError({ statusCode: 401, message: 'Authentification requise' })
  }

  // Confirmation : le client doit renvoyer le pseudo exact du compte
  const body = await readBody<{ username?: string }>(event)
  const admin = useServiceClient()
  const { data: profile } = await admin.from('profiles').select('username').eq('id', userId).maybeSingle()
  if (!profile || body?.username !== profile.username) {
    throw createError({ statusCode: 400, message: 'Confirmation incorrecte' })
  }

  // Fichiers de l'utilisateur (dossier "<user_id>/") dans les buckets avatars et imports
  for (const bucket of ['avatars', 'imports']) {
    const { data: files } = await admin.storage.from(bucket).list(userId, { limit: 1000 })
    if (files?.length) {
      const { error } = await admin.storage.from(bucket).remove(files.map(file => `${userId}/${file.name}`))
      if (error) console.error(`Erreur suppression des fichiers ${bucket} :`, error)
    }
  }

  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) {
    console.error('Erreur suppression du compte :', error)
    throw createError({ statusCode: 500, message: 'Le compte n\'a pas pu être supprimé' })
  }

  return { deleted: true }
})
