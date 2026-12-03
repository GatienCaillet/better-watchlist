<!-- components/NotificationsDropdown.vue -->
<template>
  <div ref="rootEl" class="dropdown position-relative">
    <button
      type="button"
      class="btn btn-icon bg-white border position-relative"
      :aria-label="$t('notifications.title')"
      :aria-expanded="open"
      @click="toggleMenu"
    >
      <i class="bi bi-bell" aria-hidden="true"></i>
      <span
        v-if="unreadCount > 0"
        class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-dark notif-badge"
      >
        {{ unreadCount > 9 ? '9+' : unreadCount }}
        <span class="visually-hidden">{{ $t('notifications.unread', { count: unreadCount }) }}</span>
      </span>
    </button>

    <div
      class="dropdown-menu dropdown-menu-end shadow-sm p-0 notif-menu"
      data-bs-popper="static"
      :class="{ show: open }"
    >
      <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-white">
        <strong class="small">{{ $t('notifications.title') }}</strong>
        <button
          v-if="unreadCount > 0"
          type="button"
          class="btn btn-link btn-sm p-0 small text-decoration-none"
          @click="markAllAsRead"
        >
          {{ $t('notifications.markAllRead') }}
        </button>
      </div>

      <div class="notif-list overflow-auto">
        <div v-if="loadingNotifications && !groupedNotifications.length" class="p-3 text-center text-muted small">
          <div class="spinner-border spinner-border-sm" role="status"></div>
        </div>

        <div v-else-if="!groupedNotifications.length" class="p-4 text-center text-muted small">
          <i class="bi bi-bell-slash fs-4 d-block mb-1" aria-hidden="true"></i>
          {{ $t('notifications.empty') }}
        </div>

        <button
          v-for="notif in displayedNotifications"
          :key="notif.id"
          type="button"
          class="dropdown-item d-flex align-items-start gap-2 px-3 py-2 border-bottom text-wrap"
          :class="notif.read_at ? 'notif-read' : 'notif-unread'"
          @click="onSelect(notif)"
        >
          <img
            v-if="notif.actor?.avatar_url"
            :src="notif.actor.avatar_url"
            :alt="notif.actor.username"
            class="notif-avatar mt-1"
          />
          <span v-else class="notif-avatar notif-initial mt-1" aria-hidden="true">
            {{ (notif.actor?.username || '?').charAt(0).toUpperCase() }}
          </span>

          <div class="flex-grow-1 min-w-0 small">
            <p class="mb-0 lh-sm">
              <strong>{{ notif.actor?.username || $t('notifications.someone') }}</strong>
              {{ ' ' + labelFor(notif) }}
            </p>
            <time class="text-muted" style="font-size: 0.72rem;" :datetime="notif.created_at" :title="formatDate(notif.created_at, locale, true)">
              {{ formatRelative(notif.created_at, locale) }}
            </time>
          </div>

          <span v-if="!notif.read_at" class="unread-dot mt-2" aria-hidden="true"></span>
        </button>
      </div>

      <div v-if="groupedNotifications.length > 5" class="border-top bg-white text-center py-1">
        <button
          type="button"
          class="btn btn-link btn-sm text-decoration-none small w-100"
          @click.stop="showAll = !showAll"
        >
          {{ showAll ? $t('notifications.showLess') : $t('notifications.showAll', { count: groupedNotifications.length }) }}
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
const { t, locale } = useI18n()
const localePath = useLocalePath()
const {
  groupedNotifications,
  unreadCount,
  loadingNotifications,
  loadNotifications,
  markIdsAsRead,
  markAllAsRead,
  subscribeNotifications
} = useNotifications()

const open = ref(false)
const showAll = ref(false)
const rootEl = ref<HTMLElement | null>(null)
let realtimeChannel: any = null

const displayedNotifications = computed(() =>
  showAll.value ? groupedNotifications.value : groupedNotifications.value.slice(0, 5)
)

const toggleMenu = () => {
  open.value = !open.value
  if (!open.value) showAll.value = false
}

const normalizeType = (rawType?: string) => {
  const up = (rawType || '').toUpperCase().trim()
  if (up === 'EVENT_INVITATION') return 'EVENT_INVITE'
  if (up === 'EVENT_RESPONSE') return 'EVENT_RESPONSE'
  if (up === 'POST_SHARE') return 'SHARE'
  if (up === 'POST_REACTION') return 'REACTION'
  if (up.includes('MESSAGE') || up === 'DM') return 'MESSAGE'
  if (up.includes('FOLLOW')) return 'FOLLOW'
  if (up.includes('WATCHLIST')) return 'WATCHLIST_INVITE'
  if (up.includes('LIKE')) return 'LIKE'
  if (up.includes('COMMENT')) return 'COMMENT'
  return up || 'DEFAULT'
}

const labelFor = (notif: any) => {
  const normalized = normalizeType(notif.type)
  if (normalized === 'MESSAGE' && notif.count > 1) {
    return t('notifications.types.MESSAGE_MULTIPLE', { count: notif.count })
  }
  const key = `notifications.types.${normalized}`
  const translated = t(key)
  return translated !== key ? translated : t('notifications.types.DEFAULT')
}


const onSelect = async (notif: any) => {
  open.value = false
  showAll.value = false
  await markIdsAsRead(notif.ids || [notif.id])

  const type = normalizeType(notif.type)

  if (type === 'MESSAGE') {
    await navigateTo(
      notif.actor_id
        ? localePath({ path: '/messages', query: { with: notif.actor_id } })
        : localePath('/messages')
    )
  } else if (type === 'FOLLOW') {
    await navigateTo(localePath('/contacts'))
  } else if (type === 'WATCHLIST_INVITE') {
    // entity_id = la liste collaborative concernée
    await navigateTo(localePath(notif.entity_id ? `/shared-watchlists/${notif.entity_id}` : '/shared-watchlists'))
  } else if (['LIKE', 'COMMENT', 'SHARE', 'REACTION'].includes(type) && notif.entity_id) {
    // entity_id = la publication concernée (pour un partage : le nouveau post)
    await navigateTo(localePath(`/post/${notif.entity_id}`))
  } else if (type === 'EVENT_INVITE' || type === 'EVENT_RESPONSE') {
    // entity_id = l'événement : l'invité y répond, l'organisateur y voit les réponses
    await navigateTo(localePath(notif.entity_id ? `/events/${notif.entity_id}` : '/events'))
  }
}

const onDocClick = (e: MouseEvent) => {
  if (open.value && rootEl.value && !rootEl.value.contains(e.target as Node)) {
    open.value = false
    showAll.value = false
  }
}

onMounted(async () => {
  document.addEventListener('click', onDocClick)
  await loadNotifications()
  realtimeChannel = subscribeNotifications()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  if (realtimeChannel) realtimeChannel.unsubscribe()
})
</script>

<style lang="scss" scoped>
.notif-badge {
  font-size: 0.65rem;
  padding: 0.25em 0.45em;
}

.notif-menu {
  width: 320px;
  max-width: 90vw;
  overflow: hidden;
}

.notif-list {
  max-height: 360px;
}

.notif-unread {
  background-color: var(--bw-surface-2);
}

.notif-read {
  opacity: 0.62;
  transition: opacity 0.15s ease;

  &:hover {
    opacity: 1;
  }
}

.notif-avatar {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--bw-border);
}

.notif-initial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bw-ink);
  font-weight: 700;
  font-size: 0.8rem;
}

.unread-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--bw-ink);
  flex-shrink: 0;
}
</style>