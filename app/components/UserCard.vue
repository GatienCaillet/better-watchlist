<!-- components/UserCard.vue -->
<template>
  <article class="card h-100 p-3 d-flex flex-column justify-content-between gap-3">
    <div class="d-flex align-items-start gap-3">
      <!-- Avatar image ou initiale (cohérent avec la navbar) -->
      <img
        v-if="member.avatar_url"
        :src="member.avatar_url"
        :alt="member.username"
        class="member-avatar flex-shrink-0"
      />
      <span v-else class="member-avatar member-initial flex-shrink-0" aria-hidden="true">
        {{ member.username.charAt(0).toUpperCase() }}
      </span>

      <div class="min-w-0 flex-grow-1">
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <strong class="text-truncate">{{ member.username }}</strong>
          <span v-if="member.is_professional" class="badge badge-pro small">
            <i class="bi bi-patch-check-fill me-1" aria-hidden="true"></i>Pro
          </span>
        </div>

        <span v-if="followsYou" class="badge text-bg-secondary mt-1">
          {{ $t('contacts.followsYou') }}
        </span>

        <p v-if="member.bio" class="text-muted small mt-2 mb-0 member-bio">
          {{ member.bio }}
        </p>
      </div>
    </div>

    <!-- Actions : écrire un message ou gérer l'abonnement -->
    <div class="d-flex align-items-center gap-2 pt-2 border-top">
      <NuxtLinkLocale
        :to="{ path: '/messages', query: { with: member.id } }"
        class="btn btn-sm btn-outline-secondary flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
      >
        <i class="bi bi-chat-dots" aria-hidden="true"></i>
        <span>{{ $t('contacts.message') }}</span>
        <span
          v-if="unreadCount && unreadCount > 0"
          class="badge rounded-pill bg-dark ms-1"
          :aria-label="$t('notifications.unread', { count: unreadCount })"
        >
          {{ unreadCount > 9 ? '9+' : unreadCount }}
        </span>
      </NuxtLinkLocale>

      <button
        type="button"
        class="btn btn-sm flex-grow-1"
        :class="following ? 'btn-outline-secondary' : 'btn-primary'"
        :aria-pressed="following"
        :disabled="busy"
        @click="$emit('toggleFollow', member)"
      >
        <i class="bi" :class="following ? 'bi-person-check-fill' : 'bi-person-plus'" aria-hidden="true"></i>
        {{ following ? $t('contacts.followingState') : $t('contacts.follow') }}
      </button>
    </div>
  </article>
</template>

<script lang="ts" setup>
defineProps<{
  member: {
    id: string
    username: string
    avatar_url?: string | null
    bio?: string | null
    is_professional?: boolean
  }
  following: boolean
  followsYou?: boolean
  busy?: boolean
  unreadCount?: number
}>()

defineEmits<{
  toggleFollow: [member: any]
}>()
</script>

<style lang="scss" scoped>
.member-avatar {
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--bw-border);
}

.member-initial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bw-ink);
  font-weight: 700;
  font-size: 1.1rem;
}

.member-bio {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>