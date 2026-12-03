<template>
  <!-- Décoratif : le pseudo est toujours affiché à côté -->
  <img
    v-if="profile?.avatar_url"
    :src="profile.avatar_url"
    alt=""
    class="rounded-circle object-fit-cover flex-shrink-0 avatar"
    :width="size"
    :height="size"
  />
  <span
    v-else
    class="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0 avatar avatar-initial"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size / 2.4}px` }"
    aria-hidden="true"
  >
    {{ (profile?.username || '?').charAt(0).toUpperCase() }}
  </span>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  profile: { username?: string; avatar_url?: string | null } | null
  size?: number
}>(), { size: 40 })
</script>

<style lang="scss" scoped>
.avatar {
  border: 1px solid var(--bw-border);
}

.avatar-initial {
  background: var(--bw-placeholder);
  color: var(--bw-ink);
}
</style>
