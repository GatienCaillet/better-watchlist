<template>
  <div class="container page-container auth-page">
    <div class="card shadow p-4 p-sm-5 mx-auto">
      <div class="text-center mb-4">
        <span class="auth-logo mx-auto mb-3" aria-hidden="true"><i class="bi bi-key"></i></span>
        <h1 class="h3 mb-1">{{ $t('resetPassword.forgotTitle') }}</h1>
        <p class="text-muted small mb-0">{{ $t('resetPassword.forgotSubtitle') }}</p>
      </div>

      <!-- On affiche le même message que l'adresse existe ou non (pas de fuite d'information) -->
      <div v-if="sent" class="alert alert-success d-flex gap-2 small mb-0" role="status">
        <i class="bi bi-envelope-check" aria-hidden="true"></i>
        <span>{{ $t('resetPassword.emailSent', { email }) }}</span>
      </div>

      <form v-else novalidate @submit.prevent="sendLink">
        <div class="mb-4">
          <label for="forgot-email" class="form-label">{{ $t('auth.email') }}</label>
          <input
            id="forgot-email"
            v-model.trim="email"
            type="email"
            class="form-control"
            :class="{ 'is-invalid': emailError }"
            aria-describedby="forgot-email-error"
            autocomplete="email"
            :placeholder="$t('auth.emailPlaceholder')"
            required
          />
          <div v-if="emailError" id="forgot-email-error" class="invalid-feedback">{{ $t('auth.emailInvalid') }}</div>
        </div>

        <div v-if="errorMessage" class="alert alert-danger d-flex gap-2 py-2 small" role="alert">
          <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          <span>{{ errorMessage }}</span>
        </div>

        <button type="submit" class="btn btn-primary w-100 py-2" :disabled="loading">
          <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ loading ? $t('resetPassword.sending') : $t('resetPassword.sendLink') }}
        </button>
      </form>

      <p class="text-center text-muted small mt-4 mb-0">
        <NuxtLinkLocale to="/login" class="link-success fw-semibold">
          <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('resetPassword.backToLogin') }}
        </NuxtLinkLocale>
      </p>
    </div>
  </div>
</template>

<script lang="ts" setup>
const supabase = useSupabaseClient()
const localePath = useLocalePath()
const route = useRoute()
const { t } = useI18n()

useHead({ title: () => t('resetPassword.forgotTitle') })

// L'e-mail saisi sur la page de connexion est repris pour éviter de le retaper
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const loading = ref(false)
const sent = ref(false)
const emailError = ref(false)
const errorMessage = ref('')

const sendLink = async () => {
  errorMessage.value = ''
  emailError.value = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)
  if (emailError.value) return

  loading.value = true
  // Le lien de l'e-mail ramène sur /reset-password avec une session de récupération
  const { error } = await supabase.auth.resetPasswordForEmail(email.value, {
    redirectTo: `${window.location.origin}${localePath('/reset-password')}`
  })
  loading.value = false

  if (error && error.message.toLowerCase().includes('rate limit')) {
    errorMessage.value = t('auth.rateLimited')
    return
  }
  if (error) console.error('Erreur réinitialisation :', error)
  sent.value = true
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
