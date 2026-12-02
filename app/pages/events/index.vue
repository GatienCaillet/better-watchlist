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
    <ul v-else class="list-group list-unstyled">
      <li v-for="event in events" :key="event.id">
        <NuxtLinkLocale :to="`/events/${event.id}`" class="list-group-item list-group-item-action">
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
          </span>
        </NuxtLinkLocale>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { useEvents, type EventSummary } from '~/composables/useEvents'

definePageMeta({ middleware: 'auth' })

const { t, locale } = useI18n()
const { userId } = useCurrentUser()
const { listEvents } = useEvents()
const events = ref<EventSummary[]>([])
const loading = ref(true)
const loadError = ref(false)

useHead({ title: () => t('events.title') })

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

onMounted(loadEvents)
</script>
