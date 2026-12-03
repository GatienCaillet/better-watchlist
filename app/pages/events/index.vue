<template>
  <div class="container page-container">
    <header class="page-toolbar">
      <h1 class="page-title mb-0">{{ $t('events.title') }}</h1>
      <NuxtLinkLocale to="/events/new" class="btn btn-primary">{{ $t('events.create') }}</NuxtLinkLocale>
    </header>

    <p v-if="loading" class="text-muted" role="status">{{ $t('events.loading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger">
      <p role="alert">{{ $t('events.loadError') }}</p>
      <button type="button" class="btn btn-outline-danger" @click="loadEvents">{{ $t('events.retry') }}</button>
    </div>
    <p v-else-if="!events.length" class="empty-state text-center text-muted p-4">{{ $t('events.empty') }}</p>

    <template v-else>
      <!-- Invitations en cours : on répond directement depuis la liste -->
      <section v-if="pendingInvitations.length" class="mb-4" aria-labelledby="pending-invitations">
        <h2 id="pending-invitations" class="section-title d-flex align-items-center gap-2">
          <i class="bi bi-envelope-paper" aria-hidden="true"></i>
          {{ $t('invitations.pendingTitle') }}
          <span class="badge rounded-pill bg-dark">{{ pendingInvitations.length }}</span>
        </h2>
        <ul class="list-unstyled d-grid gap-2 mb-0">
          <li v-for="event in pendingInvitations" :key="event.id" class="card p-3 invitation-card">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div class="min-w-0">
                <NuxtLinkLocale :to="`/events/${event.id}`" class="fw-semibold text-break text-body-emphasis">
                  {{ event.title }}
                </NuxtLinkLocale>
                <p class="small text-muted mb-0">
                  {{ $t('invitations.invitedBy', { name: event.organizer?.username || $t('notifications.someone') }) }} ·
                  {{ $t(`events.types.${event.event_type}`) }} ·
                  <time :datetime="event.event_date">{{ formatDate(event.event_date, locale, true) }}</time>
                </p>
              </div>
              <div class="d-flex gap-2">
                <button
                  type="button"
                  class="btn btn-sm btn-primary"
                  :disabled="respondingId === event.id"
                  :aria-label="$t('invitations.acceptNamed', { name: event.title })"
                  @click="respond(event, 'ACCEPTED')"
                >
                  <i class="bi bi-check-lg" aria-hidden="true"></i> {{ $t('events.accept') }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :disabled="respondingId === event.id"
                  :aria-label="$t('invitations.declineNamed', { name: event.title })"
                  @click="respond(event, 'DECLINED')"
                >
                  <i class="bi bi-x-lg" aria-hidden="true"></i> {{ $t('events.decline') }}
                </button>
              </div>
            </div>
          </li>
        </ul>
        <p v-if="respondError" class="small text-danger mt-2 mb-0" role="alert">{{ $t('events.responseError') }}</p>
      </section>

      <section v-if="otherEvents.length" aria-labelledby="all-events">
        <h2 v-if="pendingInvitations.length" id="all-events" class="section-title">{{ $t('invitations.otherEvents') }}</h2>
        <ul class="list-group list-unstyled">
          <li v-for="event in otherEvents" :key="event.id">
            <NuxtLinkLocale :to="`/events/${event.id}`" class="list-group-item list-group-item-action" :class="{ 'past-event': isPast(event) }">
              <div class="d-flex flex-wrap justify-content-between gap-1">
                <span class="fw-semibold text-break">{{ event.title }}</span>
                <span v-if="event.created_by === userId" class="text-muted small">{{ $t('events.organizer') }}</span>
                <span v-else-if="event.my_invitation[0]" class="text-muted small">
                  {{ $t(`events.status.${event.my_invitation[0].status}`) }}
                </span>
              </div>
              <span class="text-muted small">
                {{ $t(`events.types.${event.event_type}`) }} ·
                <time :datetime="event.event_date">{{ formatDate(event.event_date, locale, true) }}</time>
                <template v-if="isPast(event)"> · {{ $t('invitations.past') }}</template>
              </span>
            </NuxtLinkLocale>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useEvents, type EventSummary, type InvitationStatus } from '~/composables/useEvents'

definePageMeta({ middleware: 'auth' })

const { t, locale } = useI18n()
const { userId } = useCurrentUser()
const { listEvents } = useEvents()
const { respondToInvitation } = useEventInvitations()
const events = ref<EventSummary[]>([])
const loading = ref(true)
const loadError = ref(false)
const respondingId = ref<string | null>(null)
const respondError = ref(false)

useHead({ title: () => t('events.title') })

const isPast = (event: EventSummary) => Date.parse(event.event_date) < Date.now()
const isPendingInvitation = (event: EventSummary) =>
  event.created_by !== userId.value && event.my_invitation[0]?.status === 'PENDING' && !isPast(event)

const pendingInvitations = computed(() => events.value.filter(isPendingInvitation))
const otherEvents = computed(() => events.value.filter(event => !isPendingInvitation(event)))

const loadEvents = async () => {
  if (!userId.value) {
    loading.value = false
    return
  }
  loading.value = true
  const { data, error } = await listEvents(userId.value)
  const now = Date.now()
  const allEvents = data ?? []
  events.value = [
    ...allEvents.filter(event => Date.parse(event.event_date) >= now),
    ...allEvents.filter(event => Date.parse(event.event_date) < now).reverse()
  ]
  loadError.value = !!error
  loading.value = false
}

const respond = async (event: EventSummary, status: Exclude<InvitationStatus, 'PENDING'>) => {
  respondingId.value = event.id
  respondError.value = false
  const { data, error } = await respondToInvitation(event.id, status)
  respondingId.value = null
  if (error || !data) {
    respondError.value = true
    return
  }
  event.my_invitation = [{ status: data.status }]
}

onMounted(loadEvents)
</script>

<style lang="scss" scoped>
.invitation-card {
  border-left: 3px solid var(--bw-ink) !important;
}

.min-w-0 {
  min-width: 0;
}

.past-event {
  opacity: 0.7;
}
</style>
