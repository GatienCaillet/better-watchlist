<template>
  <div class="container page-container auth-page">
    <div class="card shadow p-4 p-sm-5 mx-auto">
      <div class="text-center mb-4">
        <span class="auth-logo mx-auto mb-3" aria-hidden="true"><i class="bi bi-shield-lock"></i></span>
        <h1 class="h3 mb-1">{{ $t('resetPassword.newTitle') }}</h1>
        <p class="text-muted small mb-0">{{ $t('resetPassword.newSubtitle') }}</p>
      </div>

      <!-- Le lien de l'e-mail ouvre une session de récupération : sans elle, on ne peut rien changer -->
      <div v-if="checking" class="text-center py-3">
        <div class="spinner-border spinner-border-sm text-secondary" role="status">
          <span class="visually-hidden">{{ $t('resetPassword.checking') }}</span>
        </div>
      </div>

      <div v-else-if="!user" class="alert alert-warning small mb-0" role="alert">
        <p class="mb-2">{{ $t('resetPassword.invalidLink') }}</p>
        <NuxtLinkLocale to="/forgot-password" class="alert-link">{{ $t('resetPassword.askNewLink') }}</NuxtLinkLocale>
      </div>

      <div v-else-if="done" class="alert alert-success d-flex gap-2 small mb-0" role="status">
        <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
        <span>{{ $t('resetPassword.updated') }}</span>
      </div>

      <form v-else novalidate @submit.prevent="updatePassword">
        <div class="mb-3">
          <label for="reset-password" class="form-label">{{ $t('resetPassword.newPassword') }}</label>
          <div class="input-group">
            <input
              id="reset-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="form-control"
              :class="{ 'is-invalid': submitted && passwordTooShort }"
              aria-describedby="reset-password-help"
              autocomplete="new-password"
              :placeholder="$t('auth.newPasswordPlaceholder')"
              required
            />
            <button
              type="button"
              class="btn btn-outline-secondary"
              :aria-label="$t(showPassword ? 'resetPassword.hide' : 'resetPassword.show')"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <i class="bi" :class="showPassword ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
            </button>
          </div>
          <div id="reset-password-help" class="form-text" :class="{ 'text-danger': submitted && passwordTooShort }">
            {{ $t('auth.passwordHelp') }}
          </div>
        </div>

        <div class="mb-4">
          <label for="reset-confirm" class="form-label">{{ $t('resetPassword.confirmPassword') }}</label>
          <input
            id="reset-confirm"
            v-model="confirmation"
            :type="showPassword ? 'text' : 'password'"
            class="form-control"
            :class="{ 'is-invalid': submitted && mismatch }"
            aria-describedby="reset-confirm-error"
            autocomplete="new-password"
            required
          />
          <div v-if="submitted && mismatch" id="reset-confirm-error" class="invalid-feedback">
            {{ $t('resetPassword.mismatch') }}
          </div>
        </div>

        <div v-if="errorMessage" class="alert alert-danger d-flex gap-2 py-2 small" role="alert">
          <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          <span>{{ errorMessage }}</span>
        </div>

        <button type="submit" class="btn btn-primary w-100 py-2" :disabled="loading">
          <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ $t('resetPassword.save') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
const supabase = useSupabaseClient()
const user = useSupabaseUser()
const localePath = useLocalePath()
const { t } = useI18n()

useHead({ title: () => t('resetPassword.newTitle') })

const password = ref('')
const confirmation = ref('')
const showPassword = ref(false)
const submitted = ref(false)
const loading = ref(false)
const done = ref(false)
const errorMessage = ref('')
// Le client Supabase échange le code du lien contre une session juste après le chargement
const checking = ref(true)

const passwordTooShort = computed(() => password.value.length < 8)
const mismatch = computed(() => password.value !== confirmation.value)

watch(user, (value) => {
  if (value) checking.value = false
})

onMounted(async () => {
  await supabase.auth.getSession()
  // Laisse le temps à l'échange du code (?code=...) présent dans l'URL
  if (!user.value && new URLSearchParams(window.location.search).has('code')) {
    await new Promise(resolve => setTimeout(resolve, 1500))
  }
  checking.value = false
})

const updatePassword = async () => {
  submitted.value = true
  errorMessage.value = ''
  if (passwordTooShort.value || mismatch.value) return

  loading.value = true
  const { error } = await supabase.auth.updateUser({ password: password.value })
  loading.value = false

  if (error) {
    errorMessage.value = error.message.toLowerCase().includes('different')
      ? t('resetPassword.samePassword')
      : t('resetPassword.error')
    return
  }

  done.value = true
  setTimeout(() => navigateTo(localePath('/')), 2000)
}
</script>

<style lang="scss" scoped>
.auth-page .card {
  max-width: 440px;
}

.auth-logo {
  width: 3rem;
  height: 3rem;
  border-radius: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-ink);
  color: #fff;
  font-size: 1.4rem;
}
</style>
