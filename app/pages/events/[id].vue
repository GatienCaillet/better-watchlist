<template>
  <div class="container page-container">
    <NuxtLinkLocale to="/events" class="d-inline-block mb-3">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('events.title') }}
    </NuxtLinkLocale>

    <p v-if="loading" class="text-muted" role="status">{{ $t('events.loadingDetail') }}</p>
    <div v-else-if="loadError" class="alert alert-danger">
      <p role="alert">{{ $t('events.loadDetailError') }}</p>
      <button type="button" class="btn btn-outline-danger" @click="loadEvent">{{ $t('events.retry') }}</button>
    </div>
    <h1 v-else-if="!event" class="page-title">{{ $t('events.unavailable') }}</h1>

    <template v-else>
      <header class="page-toolbar">
        <h1 class="page-title mb-0 text-break">{{ event.title }}</h1>
        <div v-if="isOrganizer" class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-outline-primary" :disabled="saving" @click="toggleEdit">
            {{ $t(editing ? 'events.cancel' : 'events.edit') }}
          </button>
          <button type="button" class="btn btn-outline-danger" :disabled="saving" @click="deleteEvent">
            {{ $t('events.delete') }}
          </button>
        </div>
      </header>
      <p v-if="actionError" class="alert alert-danger" role="alert">{{ $t(actionError) }}</p>

      <div v-if="editing" class="card card-body mb-4">
        <EventForm :initial="event" :saving="saving" @save="updateEvent" />
      </div>
      <dl v-else class="card card-body mb-4">
        <dt>{{ $t('events.type') }}</dt>
        <dd>{{ $t(`events.types.${event.event_type}`) }}</dd>
        <dt>{{ $t('events.date') }}</dt>
        <dd><time :datetime="event.event_date">{{ formatLongDate(event.event_date, locale) }}</time></dd>
        <dt v-if="event.location">{{ $t('events.place') }}</dt>
        <dd v-if="event.location" class="text-break">{{ event.location }}</dd>
        <dt v-if="event.movie && event.movie_id">{{ $t('events.film') }}</dt>
        <dd v-if="event.movie && event.movie_id">
          <NuxtLinkLocale :to="`/movie/${event.movie_id}`">{{ movieTitle(event.movie, locale) }}</NuxtLinkLocale>
        </dd>
        <dt>{{ $t('events.organizer') }}</dt>
        <dd class="mb-0 d-flex flex-wrap align-items-center gap-2">
          <span class="text-break">{{ event.organizer.username }}</span>
          <FollowButton :profile="{ id: event.created_by, username: event.organizer.username }" />
        </dd>
      </dl>

      <section v-if="myInvitation" class="mb-4" aria-labelledby="event-response">
        <h2 id="event-response" class="h5">{{ $t('events.yourResponse') }}</h2>
        <p class="text-muted" role="status">{{ $t(`events.status.${myInvitation.status}`) }}</p>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-primary" :disabled="saving || myInvitation.status === 'ACCEPTED'" @click="respond('ACCEPTED')">
            {{ $t('events.accept') }}
          </button>
          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="saving || myInvitation.status === 'DECLINED'"
            @click="respond('DECLINED')"
          >
            {{ $t('events.decline') }}
          </button>
        </div>
      </section>

      <section aria-labelledby="event-guests">
        <h2 id="event-guests" class="h5">{{ $t('events.guests') }}</h2>
        <!-- Résumé des réponses : l'organisateur voit d'un coup d'œil qui n'a pas encore répondu -->
        <p v-if="event.event_invitations.length" class="small text-muted">
          {{ $t('invitations.summary', responseCounts) }}
        </p>
        <p v-if="!event.event_invitations.length" class="text-muted">{{ $t('events.noGuests') }}</p>
        <ul v-else class="list-group">
          <li
            v-for="invitation in event.event_invitations"
            :key="invitation.invitee_id"
            class="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2"
          >
            <span class="text-break">
              {{ invitation.profile.username }}
              <span v-if="invitation.invitee_id === userId" class="text-muted small">({{ $t('contactsFromEvent.you') }})</span>
            </span>
            <span class="d-flex flex-wrap align-items-center gap-2">
              <span class="text-muted small">{{ $t(`events.status.${invitation.status}`) }}</span>
              <!-- Ajouter un autre participant à ses contacts directement depuis l'événement -->
              <FollowButton :profile="{ id: invitation.invitee_id, username: invitation.profile.username }" />
            </span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useEvents, type EventDetail, type EventFields, type InvitationStatus } from '~/composables/useEvents'

definePageMeta({ middleware: 'auth', key: route => String(route.params.id) })

const supabase = useSupabaseClient()
const { t, locale } = useI18n()
const { userId } = useCurrentUser()
const { getEvent } = useEvents()
const { respondToInvitation } = useEventInvitations()
const localePath = useLocalePath()
const id = String(useRoute().params.id)
const event = ref<EventDetail | null>(null)
const loading = ref(true)
const loadError = ref(false)
const actionError = ref('')
const saving = ref(false)
const editing = ref(false)

const isOrganizer = computed(() => !!event.value && event.value.created_by === userId.value)
const responseCounts = computed(() => {
  const invitations = event.value?.event_invitations ?? []
  return {
    accepted: invitations.filter(invite => invite.status === 'ACCEPTED').length,
    pending: invitations.filter(invite => invite.status === 'PENDING').length,
    declined: invitations.filter(invite => invite.status === 'DECLINED').length
  }
})
const myInvitation = computed(() => event.value?.event_invitations.find(invite => invite.invitee_id === userId.value))

useHead({ title: () => event.value?.title ?? t('events.title') })

const loadEvent = async () => {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
    loading.value = false
    return
  }

  loading.value = true
  const { data, error } = await getEvent(id)
  event.value = data
  loadError.value = !!error
  loading.value = false
}

const toggleEdit = () => {
  actionError.value = ''
  editing.value = !editing.value
}

const updateEvent = async (fields: EventFields) => {
  if (!isOrganizer.value || saving.value) return

  saving.value = true
  actionError.value = ''
  const { error } = await supabase.from('events').update(fields).eq('id', id).select('id').single()
  if (error) {
    actionError.value = 'events.updateError'
  } else {
    editing.value = false
    await loadEvent()
  }
  saving.value = false
}

const deleteEvent = async () => {
  if (!event.value || !isOrganizer.value || saving.value) return
  if (!window.confirm(t('events.confirmDelete', { name: event.value.title }))) return

  saving.value = true
  actionError.value = ''
  const { error } = await supabase.from('events').delete().eq('id', id).select('id').single()
  if (error) {
    actionError.value = 'events.deleteError'
  } else {
    await navigateTo(localePath('/events'))
  }
  saving.value = false
}

const respond = async (status: Exclude<InvitationStatus, 'PENDING'>) => {
  const invitation = myInvitation.value
  if (!invitation || invitation.status === status || saving.value) return

  saving.value = true
  actionError.value = ''
  const { data, error } = await respondToInvitation(id, status)

  if (error || !data) {
    actionError.value = 'events.responseError'
  } else {
    invitation.status = data.status
  }
  saving.value = false
}

// Abonnements chargés pour savoir qui est déjà dans les contacts
const { loadContacts } = useContacts()
onMounted(() => Promise.all([loadEvent(), loadContacts()]))
</script>
