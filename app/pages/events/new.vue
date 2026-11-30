<template>
  <div class="container page-container">
    <NuxtLinkLocale to="/events" class="d-inline-block mb-3">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('events.title') }}
    </NuxtLinkLocale>
    <h1 class="page-title mb-3">{{ $t('events.create') }}</h1>

    <div class="card card-body">
      <EventForm :saving="saving" :can-save="invitees.length >= minimumInvitees && !lookingUp" @save="createEvent">
        <section class="mt-4" aria-labelledby="event-invitees">
          <h2 id="event-invitees" class="h5">{{ $t('events.guests') }}</h2>
          <p id="event-invite-help" class="text-muted small">{{ $t('events.minimumGuests') }}</p>
          <label for="event-invite-username" class="form-label">{{ $t('events.username') }}</label>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <input
              id="event-invite-username"
              v-model.trim="username"
              type="text"
              maxlength="30"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              class="form-control"
              aria-describedby="event-invite-help"
              :disabled="lookingUp"
              @keydown.enter.prevent="addInvitee"
            />
            <button type="button" class="btn btn-outline-primary text-nowrap" :disabled="!username || lookingUp" @click="addInvitee">
              {{ $t('events.addGuest') }}
            </button>
          </div>
          <p v-if="lookingUp" class="text-muted small mt-2 mb-0" role="status">{{ $t('events.searching') }}</p>
          <p v-else-if="lookupError" class="text-danger small mt-2 mb-0" role="alert">{{ $t(lookupError) }}</p>
          <ul v-if="invitees.length" class="list-group mt-3">
            <li v-for="invitee in invitees" :key="invitee.id" class="list-group-item d-flex align-items-center justify-content-between gap-2">
              <span class="text-break">{{ invitee.username }}</span>
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary"
                :aria-label="$t('events.removeGuestNamed', { name: invitee.username })"
                @click="invitees = invitees.filter(guest => guest.id !== invitee.id)"
              >
                {{ $t('events.removeGuest') }}
              </button>
            </li>
          </ul>
        </section>
      </EventForm>
      <p v-if="saveError" class="alert alert-danger mt-3 mb-0" role="alert">{{ $t('events.createError') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EventFields } from '~/composables/useEvents'

definePageMeta({ middleware: 'auth' })

const minimumInvitees = 3
const supabase = useSupabaseClient()
const { userId } = useCurrentUser()
const { t } = useI18n()
const localePath = useLocalePath()
const invitees = ref<{ id: string; username: string }[]>([])
const username = ref('')
const lookingUp = ref(false)
const lookupError = ref('')
const saving = ref(false)
const saveError = ref(false)

useHead({ title: () => t('events.create') })

const addInvitee = async () => {
  if (!username.value || saving.value || lookingUp.value) return

  lookingUp.value = true
  lookupError.value = ''
  const { data, error } = await supabase.from('profiles')
    .select('id, username').eq('username', username.value).maybeSingle()
    .overrideTypes<{ id: string; username: string }, { merge: false }>()

  lookingUp.value = false
  if (error) {
    lookupError.value = 'events.lookupError'
    return
  }
  if (!data) {
    lookupError.value = 'events.guestNotFound'
    return
  }
  if (data.id === userId.value || invitees.value.some(guest => guest.id === data.id)) {
    lookupError.value = data.id === userId.value ? 'events.selfInvite' : 'events.duplicateGuest'
    return
  }
  invitees.value.push(data)
  username.value = ''
}

const createEvent = async (fields: EventFields) => {
  if (saving.value || lookingUp.value || !userId.value || invitees.value.length < minimumInvitees) return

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
</script>
