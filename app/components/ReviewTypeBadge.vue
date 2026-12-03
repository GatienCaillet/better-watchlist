<template>
  <span class="badge d-inline-flex align-items-center gap-1 review-badge" :class="{ joke: type === 'JOKE' }">
    <i class="bi" :class="type === 'SERIOUS' ? 'bi-film' : 'bi-emoji-laughing'" aria-hidden="true"></i>
    {{ type === 'SERIOUS' ? $t('review.serious') : $t('review.joke') }}
  </span>
</template>

<script lang="ts" setup>
// Même icône et même style partout pour distinguer critique sérieuse et blague
defineProps<{ type: 'SERIOUS' | 'JOKE' }>()
</script>

<style lang="scss" scoped>
.review-badge {
  background: var(--bw-accent-soft);
  color: var(--bw-ink);
  border: 1px solid var(--bw-border-strong);
  font-weight: 500;

  &.joke {
    background: #fef3c7;
    border-color: #fcd34d;
    color: #78350f;
  }
}
</style>
