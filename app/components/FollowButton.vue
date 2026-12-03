<template>
  <!-- Ajout en contact (abonnement) depuis n'importe quelle liste de personnes -->
  <button
    v-if="profile.id !== userId"
    type="button"
    class="btn btn-sm"
    :class="following ? 'btn-outline-secondary' : 'btn-primary'"
    :aria-pressed="following"
    :aria-label="$t(following ? 'contactsFromEvent.unfollowNamed' : 'contactsFromEvent.followNamed', { name: profile.username })"
    :title="following ? $t('contactsFromEvent.unfollowHint') : undefined"
    :disabled="pendingIds.has(profile.id)"
    @click="toggleFollow(profile)"
  >
    <i class="bi" :class="following ? 'bi-person-check-fill' : 'bi-person-plus'" aria-hidden="true"></i>
    <span class="ms-1">{{ following ? $t('contacts.followingState') : $t('contacts.follow') }}</span>
  </button>
</template>

<script lang="ts" setup>
const props = defineProps<{ profile: { id: string; username: string; avatar_url?: string | null } }>()

const { userId } = useCurrentUser()
const { isFollowing, toggleFollow, pendingIds } = useContacts()
const following = computed(() => isFollowing(props.profile.id))
</script>
