<template>
  <div class="container page-container">
    <NuxtLinkLocale to="/events" class="d-inline-block mb-3">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('events.title') }}
    </NuxtLinkLocale>
    <h1 class="page-title mb-3">{{ $t('events.create') }}</h1>

    <p v-if="prefillLoading" class="text-muted" role="status">{{ $t('events.loadingWatchlist') }}</p>
    <div v-else class="card card-body">
      <p v-if="prefillError" class="alert alert-warning" role="status">{{ $t('events.watchlistUnavailable') }}</p>
      <EventForm :from-watchlist="prefilledMovie" :saving="saving" :can-save="invitees.length >= minimumInvitees" @save="createEvent">
        <section class="mt-4" aria-labelledby="event-invitees">
          <h2 id="event-invitees" class="h5">{{ $t('events.guests') }}</h2>
          <p class="text-muted small">{{ $t('events.minimumGuests') }}</p>
          <ProfilePicker
            v-model="invitees"
            :excluded-ids="excludedIds"
            :suggestions="suggestedInvitees.length ? suggestedInvitees : contactSuggestions"
            :suggestions-label="suggestedInvitees.length ? undefined : $t('contactsFromEvent.fromContacts')"
          />
        </section>
      </EventForm>
      <p v-if="saveError" class="alert alert-danger mt-3 mb-0" role="alert">{{ $t('events.createError') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EventFields } from '~/composables/useEvents'
import { useSharedWatchlists } from '~/composables/useSharedWatchlists'
import type { MovieChoice } from '~/types/movie-selection'
import type { SelectableProfile } from '~/types/profile'

definePageMeta({ middleware: 'auth', key: route => route.fullPath })

const minimumInvitees = 1
const supabase = useSupabaseClient()
const { userId } = useCurrentUser()
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { getEventContext } = useSharedWatchlists()
const { watchlist: sourceList, movie: sourceMovie } = useRoute().query
const prefillLoading = ref(sourceList !== undefined || sourceMovie !== undefined)
const prefillError = ref(false)
const prefilledMovie = ref<MovieChoice | null>(null)
const suggestedInvitees = ref<SelectableProfile[]>([])
const invitees = ref<SelectableProfile[]>([])
const excludedIds = computed(() => userId.value ? [userId.value] : [])
const saving = ref(false)
const saveError = ref(false)

useHead({ title: () => t('events.create') })

const prefillFromWatchlist = async () => {
  if (!prefillLoading.value) return

  const movieId = typeof sourceMovie === 'string' && /^[1-9]\d*$/.test(sourceMovie) ? Number(sourceMovie) : NaN
  if (typeof sourceList !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(sourceList) || !Number.isSafeInteger(movieId)) {
    prefillError.value = true
    prefillLoading.value = false
    return
  }

  const { data, error } = await getEventContext(sourceList, movieId)
  if (error || !data?.watchlist || !data.movie) {
    prefillError.value = true
  } else {
    prefilledMovie.value = { id: movieId, title: movieTitle(data.movie, locale.value), year: data.movie.release_year?.toString() }
    suggestedInvitees.value = data.watchlist.shared_watchlist_members.map(member => member.profile)
      .sort((a, b) => a.username.localeCompare(b.username, locale.value))
  }
  prefillLoading.value = false
}

const createEvent = async (fields: EventFields) => {
  if (saving.value || !userId.value || invitees.value.length < minimumInvitees) return

  saving.value = true
  saveError.value = false
  const { data, error } = await supabase.rpc('create_event', {
    p_title: fields.title,
    p_event_type: fields.event_type,
    p_event_date: fields.event_date,
    p_location: fields.location,
    p_movie_id: fields.movie_id,
    p_invitee_ids: invitees.value.map(guest => guest.id)
  }).overrideTypes<string, { merge: false }>()

  if (error || !data) {
    saveError.value = true
    saving.value = false
    return
  }
  await navigateTo(localePath(`/events/${data}`))
  saving.value = false
}

// Sans liste partagée d'origine, on propose ses contacts (contacts mutuels d'abord, puis abonnements)
const { following, mutualContacts, loadContacts } = useContacts()
const contactSuggestions = computed<SelectableProfile[]>(() => {
  const mutualIds = new Set(mutualContacts.value.map(profile => profile.id))
  return [...following.value]
    .sort((a, b) => Number(mutualIds.has(b.id)) - Number(mutualIds.has(a.id)) || a.username.localeCompare(b.username, locale.value))
    .map(({ id, username, avatar_url }) => ({ id, username, avatar_url: avatar_url ?? null }))
})

onMounted(() => Promise.all([prefillFromWatchlist(), loadContacts()]))
</script>
