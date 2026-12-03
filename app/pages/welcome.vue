<template>
  <div class="container page-container welcome-page">
    <div class="text-center mb-4">
      <h1 class="page-title mb-1">{{ $t('onboarding.title') }}</h1>
      <p class="text-muted mb-0">{{ $t('onboarding.subtitle') }}</p>
    </div>

    <!-- Progression : 3 étapes, chacune peut être passée -->
    <ol class="steps list-unstyled d-flex justify-content-center gap-2 mb-4" :aria-label="$t('onboarding.progress')">
      <li
        v-for="(label, index) in stepLabels"
        :key="label"
        class="step"
        :class="{ active: step === index, done: step > index }"
        :aria-current="step === index ? 'step' : undefined"
      >
        <span class="step-number" aria-hidden="true">
          <i v-if="step > index" class="bi bi-check-lg"></i>
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span class="step-label">{{ label }}</span>
      </li>
    </ol>

    <div v-if="!form" class="text-center py-5">
      <div class="spinner-border text-secondary" role="status"></div>
    </div>

    <!-- Étape 1 : pseudo, photo, bio -->
    <form v-else-if="step === 0" class="card p-4" novalidate @submit.prevent="saveProfileStep">
      <h2 class="h5 mb-1">{{ $t('onboarding.profileTitle') }}</h2>
      <p class="text-muted small mb-4">{{ $t('onboarding.profileHelp') }}</p>

      <div class="mb-4">
        <AvatarUpload v-model="form.avatar_url" :username="form.username" />
      </div>

      <div class="mb-3">
        <label for="welcome-username" class="form-label">{{ $t('auth.username') }}</label>
        <div class="input-group">
          <span class="input-group-text" aria-hidden="true">@</span>
          <input
            id="welcome-username"
            v-model.trim="form.username"
            class="form-control"
            :class="{ 'is-invalid': usernameError }"
            aria-describedby="welcome-username-help"
            autocomplete="username"
            maxlength="30"
            required
          />
        </div>
        <div id="welcome-username-help" class="form-text" :class="{ 'text-danger': usernameError }">
          {{ usernameError || $t('auth.usernameHelp') }}
        </div>
        <!-- Pseudo généré automatiquement (pris ou invalide à l'inscription) : on invite à le changer -->
        <p v-if="generatedUsername" class="small text-warning-emphasis mt-1 mb-0">
          <i class="bi bi-info-circle" aria-hidden="true"></i> {{ $t('onboarding.generatedUsername') }}
        </p>
      </div>

      <div class="mb-4">
        <div class="d-flex justify-content-between">
          <label for="welcome-bio" class="form-label">{{ $t('settings.bio') }}</label>
          <small class="text-muted" aria-live="polite">{{ form.bio.length }} / 500</small>
        </div>
        <textarea
          id="welcome-bio"
          v-model="form.bio"
          rows="3"
          maxlength="500"
          class="form-control"
          :placeholder="$t('settings.bioPlaceholder')"
        ></textarea>
      </div>

      <p v-if="errorMessage" class="alert alert-danger py-2 small" role="alert">{{ errorMessage }}</p>

      <div class="d-flex justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-link text-muted px-0" @click="finish">{{ $t('onboarding.skipAll') }}</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ $t('onboarding.continue') }} <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>
    </form>

    <!-- Étape 2 : pays et plateformes de streaming -->
    <section v-else-if="step === 1" class="card p-4" aria-labelledby="welcome-platforms">
      <h2 id="welcome-platforms" class="h5 mb-1">{{ $t('onboarding.platformsTitle') }}</h2>
      <p class="text-muted small mb-4">{{ $t('onboarding.platformsHelp') }}</p>

      <div class="mb-3">
        <label for="welcome-region" class="form-label">{{ $t('settings.region') }}</label>
        <select id="welcome-region" v-model="form.watch_region" class="form-select" @change="changeRegion">
          <option v-for="region in regions" :key="region" :value="region">{{ regionName(region) }}</option>
        </select>
      </div>

      <div v-if="loadingProviders" class="text-center py-3">
        <div class="spinner-border spinner-border-sm text-secondary" role="status"></div>
      </div>
      <div v-else class="d-flex flex-wrap gap-2 mb-2" role="group" :aria-label="$t('settings.platforms')">
        <button
          v-for="provider in providers"
          :key="provider.provider_id"
          type="button"
          class="provider-btn"
          :aria-pressed="platforms.includes(provider.provider_id)"
          :title="provider.provider_name"
          :aria-label="provider.provider_name"
          @click="togglePlatform(provider.provider_id)"
        >
          <img :src="`https://image.tmdb.org/t/p/w92${provider.logo_path}`" alt="" width="52" height="52" />
          <i v-if="platforms.includes(provider.provider_id)" class="bi bi-check-circle-fill check" aria-hidden="true"></i>
        </button>
      </div>
      <p class="small text-muted mb-4" aria-live="polite">{{ $t('onboarding.platformsSelected', { count: platforms.length }) }}</p>

      <p v-if="errorMessage" class="alert alert-danger py-2 small" role="alert">{{ errorMessage }}</p>

      <div class="d-flex justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-outline-secondary" @click="step = 0">
          <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('onboarding.back') }}
        </button>
        <button type="button" class="btn btn-primary" @click="step = 2">
          {{ $t('onboarding.continue') }} <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>
    </section>

    <!-- Étape 3 : premiers contacts -->
    <section v-else class="card p-4" aria-labelledby="welcome-contacts">
      <h2 id="welcome-contacts" class="h5 mb-1">{{ $t('onboarding.contactsTitle') }}</h2>
      <p class="text-muted small mb-4">{{ $t('onboarding.contactsHelp') }}</p>

      <div v-if="loadingMembers" class="text-center py-3">
        <div class="spinner-border spinner-border-sm text-secondary" role="status"></div>
      </div>
      <p v-else-if="!members.length" class="text-muted small">{{ $t('onboarding.noMembers') }}</p>
      <ul v-else class="list-group mb-4">
        <li v-for="member in members" :key="member.id" class="list-group-item d-flex align-items-center gap-3">
          <img v-if="member.avatar_url" :src="member.avatar_url" alt="" class="member-avatar" />
          <span v-else class="member-avatar member-initial" aria-hidden="true">{{ member.username.charAt(0).toUpperCase() }}</span>
          <div class="flex-grow-1 min-w-0">
            <strong class="d-block text-truncate">{{ member.username }}</strong>
            <span class="small text-muted">{{ $t('onboarding.followers', { count: member.followersCount }) }}</span>
          </div>
          <FollowButton :profile="member" />
        </li>
      </ul>

      <div class="d-flex justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-outline-secondary" @click="step = 1">
          <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('onboarding.back') }}
        </button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="finish">
          <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ $t('onboarding.finish') }} <i class="bi bi-check-lg" aria-hidden="true"></i>
        </button>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'auth' })

const supabase = useSupabaseClient()
const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { userId, profile, platforms, loadProfile } = useCurrentUser()
const { getProviders } = useMovies()
const { loadContacts } = useContacts()

useHead({ title: () => t('onboarding.title') })

const stepLabels = computed(() => [t('onboarding.stepProfile'), t('onboarding.stepPlatforms'), t('onboarding.stepContacts')])
const step = ref(0)
const saving = ref(false)
const errorMessage = ref('')
const regions = ['FR', 'BE', 'CH', 'CA', 'US', 'GB', 'ES', 'DE', 'IT']

const form = ref<{ username: string; bio: string; avatar_url: string | null; watch_region: string } | null>(null)
watch(profile, (value) => {
  if (value && !form.value) {
    form.value = {
      username: value.username,
      bio: value.bio || '',
      avatar_url: value.avatar_url,
      watch_region: value.watch_region
    }
  }
}, { immediate: true })

// Pseudo de secours créé par le trigger handle_new_user (user_ + 12 caractères)
const generatedUsername = computed(() => /^user_[0-9a-f]{12}$/.test(profile.value?.username || ''))
const usernameError = ref('')

const regionName = (code: string) => {
  try {
    return new Intl.DisplayNames([locale.value], { type: 'region' }).of(code) || code
  } catch {
    return code
  }
}

const saveProfileStep = async () => {
  if (!form.value) return
  errorMessage.value = ''
  usernameError.value = /^[A-Za-z0-9_.]{3,30}$/.test(form.value.username) ? '' : t('auth.usernameInvalid')
  if (usernameError.value) return

  saving.value = true
  const { error } = await supabase.from('profiles').update({
    username: form.value.username,
    bio: form.value.bio.trim() || null,
    avatar_url: form.value.avatar_url
  }).eq('id', userId.value!)
  saving.value = false

  if (error) {
    if (error.code === '23505') usernameError.value = t('auth.usernameTaken')
    else errorMessage.value = t('settings.error')
    return
  }
  await loadProfile()
  step.value = 1
}

// Étape 2 : la liste des plateformes dépend du pays, enregistré dès qu'il change
const providers = ref<any[]>([])
const loadingProviders = ref(false)
const loadProviders = async () => {
  if (!form.value) return
  loadingProviders.value = true
  providers.value = await getProviders(form.value.watch_region)
  loadingProviders.value = false
}

const changeRegion = async () => {
  if (!form.value) return
  errorMessage.value = ''
  const { error } = await supabase.from('profiles').update({ watch_region: form.value.watch_region }).eq('id', userId.value!)
  if (error) errorMessage.value = t('settings.error')
  await loadProviders()
}

const togglePlatform = async (providerId: number) => {
  errorMessage.value = ''
  const selected = platforms.value.includes(providerId)
  platforms.value = selected ? platforms.value.filter(id => id !== providerId) : [...platforms.value, providerId]

  const { error } = selected
    ? await supabase.from('user_platforms').delete().eq('user_id', userId.value!).eq('provider_id', providerId)
    : await supabase.from('user_platforms').insert({ user_id: userId.value!, provider_id: providerId })

  if (error) {
    platforms.value = selected ? [...platforms.value, providerId] : platforms.value.filter(id => id !== providerId)
    errorMessage.value = t('settings.error')
  }
}

// Étape 3 : membres les plus suivis, pour ne pas démarrer avec un réseau vide
const members = ref<any[]>([])
const loadingMembers = ref(false)
const loadMembers = async () => {
  loadingMembers.value = true
  const { data } = await supabase.from('profiles')
    .select('id, username, avatar_url, followers:follows!follows_following_id_fkey(count)')
    .neq('id', userId.value!)
    .limit(50)
  members.value = (data || [])
    .map((member: any) => ({ ...member, followersCount: member.followers?.[0]?.count ?? 0 }))
    .sort((a: any, b: any) => b.followersCount - a.followersCount)
    .slice(0, 8)
  loadingMembers.value = false
}

watch(step, (value) => {
  errorMessage.value = ''
  if (value === 1 && !providers.value.length) loadProviders()
  if (value === 2 && !members.value.length) loadMembers()
})

// Fin (ou "Passer") : on mémorise dans les métadonnées du compte que l'accueil a été vu
const finish = async () => {
  saving.value = true
  await supabase.auth.updateUser({ data: { onboarded: true } })
  // Nouveau jeton pour que useSupabaseUser (claims du JWT) voie tout de suite le changement
  await supabase.auth.refreshSession()
  saving.value = false
  const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : localePath('/')
  await navigateTo(redirect)
}

onMounted(loadContacts)
</script>

<style lang="scss" scoped>
.welcome-page {
  max-width: 640px;
}

.step {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--bs-secondary-color);
  font-size: 0.85rem;

  &:not(:last-child)::after {
    content: "";
    width: 1.5rem;
    height: 1px;
    background: var(--bw-border-strong);
    margin-left: 0.4rem;
  }

  &.active,
  &.done {
    color: var(--bw-ink);
    font-weight: 600;
  }
}

.step-number {
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--bw-border-strong);
  background: #fff;
  font-size: 0.8rem;

  .active &,
  .done & {
    background: var(--bw-ink);
    border-color: var(--bw-ink);
    color: #fff;
  }
}

@media (max-width: 575.98px) {
  .step-label {
    display: none;
  }
}

.min-w-0 {
  min-width: 0;
}

.member-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--bw-border);
}

.member-initial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bw-ink);
  font-weight: 700;
}

.provider-btn {
  position: relative;
  padding: 3px;
  border-radius: 0.8rem;
  border: 2px solid var(--bw-border);
  background: #fff;

  img {
    display: block;
    border-radius: 0.6rem;
    opacity: 0.5;
    filter: grayscale(0.6);
  }

  &:hover img {
    opacity: 0.9;
    filter: none;
  }

  &[aria-pressed="true"] {
    border-color: var(--bw-accent);

    img {
      opacity: 1;
      filter: none;
    }
  }

  .check {
    position: absolute;
    top: -7px;
    right: -7px;
    color: var(--bw-accent);
    background: var(--bw-bg);
    border-radius: 50%;
    font-size: 1rem;
    line-height: 1;
  }
}
</style>
