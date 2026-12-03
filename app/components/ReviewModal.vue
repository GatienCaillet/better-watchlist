<template>
  <div
    class="modal d-block"
    tabindex="-1"
    role="dialog"
    aria-modal="true"
    aria-labelledby="review-title"
    @click.self="close"
    @keydown.esc="close"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <form novalidate @submit.prevent="submit">
          <div class="modal-header">
            <h2 id="review-title" class="modal-title h5">{{ $t('review.title', { movie: movieName }) }}</h2>
            <button type="button" class="btn-close" :aria-label="$t('review.close')" @click="close"></button>
          </div>

          <div class="modal-body">
            <div class="mb-3 text-center">
              <StarRating v-model="rating" editable />
              <div class="small text-muted mt-1" aria-live="polite">
                {{ rating ? $t(`review.ratingWords.${rating}`) : $t('review.noRating') }}
              </div>
            </div>

            <!-- Tag obligatoire (contrainte de movie_logs) : critique sérieuse ou blague -->
            <fieldset class="mb-3">
              <legend class="form-label fs-6 mb-2">{{ $t('review.type') }} <span class="text-danger" aria-hidden="true">*</span></legend>
              <div class="row g-2">
                <div class="col-6">
                  <input id="type-serious" v-model="reviewType" type="radio" class="btn-check" value="SERIOUS" />
                  <label class="type-option w-100" for="type-serious">
                    <i class="bi bi-film" aria-hidden="true"></i>
                    <strong>{{ $t('review.serious') }}</strong>
                    <small>{{ $t('review.seriousHelp') }}</small>
                  </label>
                </div>
                <div class="col-6">
                  <input id="type-joke" v-model="reviewType" type="radio" class="btn-check" value="JOKE" />
                  <label class="type-option w-100" for="type-joke">
                    <i class="bi bi-emoji-laughing" aria-hidden="true"></i>
                    <strong>{{ $t('review.joke') }}</strong>
                    <small>{{ $t('review.jokeHelp') }}</small>
                  </label>
                </div>
              </div>
              <div v-if="submitted && !reviewType" class="invalid-feedback d-block">{{ $t('review.typeRequired') }}</div>
            </fieldset>

            <div class="mb-3">
              <div class="d-flex justify-content-between">
                <label for="review-text" class="form-label">{{ $t('review.text') }}</label>
                <small class="text-muted">{{ reviewText.length }} / 5000</small>
              </div>
              <textarea
                id="review-text"
                v-model="reviewText"
                rows="5"
                maxlength="5000"
                class="form-control"
                :placeholder="reviewType === 'JOKE' ? $t('review.jokePlaceholder') : $t('review.seriousPlaceholder')"
              ></textarea>
            </div>

            <div>
              <label for="review-date" class="form-label">{{ $t('review.watchDate') }}</label>
              <input id="review-date" v-model="watchDate" type="date" :max="today" class="form-control" :lang="localeTag(locale)" aria-describedby="review-date-preview" />
              <div v-if="watchDate" id="review-date-preview" class="form-text">{{ formatLongDate(watchDate, locale, false) }}</div>
            </div>

            <div v-if="errorMessage" class="alert alert-danger d-flex gap-2 py-2 small mt-3 mb-0" role="alert">
              <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>{{ errorMessage }}
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" @click="close">{{ $t('review.cancel') }}</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              <i v-else class="bi bi-send" aria-hidden="true"></i>
              {{ $t('review.publish') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <div class="modal-backdrop show"></div>
</template>

<script lang="ts" setup>
// Repris de better-watchlist-prive (app/components/ReviewModal.vue), sans toasts
import type { ReviewType } from '~/composables/usePosts'

const props = defineProps<{ movieId: number; movieName: string }>()
const emit = defineEmits<{ close: []; published: [postId: string] }>()

const { t, locale } = useI18n()
const { createReview } = usePosts()

// Date du jour en heure locale (toISOString donnerait la date UTC)
const now = new Date()
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)

const rating = ref<number | null>(null)
const reviewType = ref<ReviewType | null>(null)
const reviewText = ref('')
const watchDate = ref<string | null>(today)
const saving = ref(false)
const submitted = ref(false)
const errorMessage = ref('')

// Fermer sans perdre par erreur un texte en cours de rédaction
const close = () => {
  if (reviewText.value.trim() && !window.confirm(t('review.discardText'))) return
  emit('close')
}

const submit = async () => {
  submitted.value = true
  if (!reviewType.value) return

  saving.value = true
  errorMessage.value = ''
  try {
    const postId = await createReview({
      movieId: props.movieId,
      rating: rating.value,
      reviewText: reviewText.value.trim(),
      reviewType: reviewType.value,
      watchDate: watchDate.value
    })
    emit('published', postId)
  } catch (error) {
    console.error(error)
    errorMessage.value = t('review.error')
  } finally {
    saving.value = false
  }
}

// Bloque le défilement de la page derrière la modale
onMounted(() => document.body.classList.add('modal-open'))
onBeforeUnmount(() => document.body.classList.remove('modal-open'))
</script>

<style lang="scss" scoped>
.type-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  padding: 0.8rem 0.5rem;
  border-radius: 0.75rem;
  border: 1px solid var(--bw-border-strong);
  cursor: pointer;
  text-align: center;
  transition: border-color 0.15s ease, background 0.15s ease;

  i {
    font-size: 1.4rem;
    color: var(--bw-ink);
  }

  small {
    color: var(--bs-secondary-color);
    font-size: 0.75rem;
  }

  &:hover {
    border-color: var(--bw-ink);
  }
}

.btn-check:checked + .type-option {
  border-color: var(--bw-ink);
  background: var(--bw-accent-soft);
}

.btn-check:focus-visible + .type-option {
  outline: 2px solid var(--bw-accent);
  outline-offset: 2px;
}
</style>
