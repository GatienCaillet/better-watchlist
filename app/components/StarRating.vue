<template>
  <!-- Mode saisie : groupe de boutons radio utilisable au clavier (flèches) -->
  <div
    v-if="editable"
    class="star-rating editable d-inline-flex"
    role="radiogroup"
    :aria-label="$t('review.ratingLabel')"
    @mouseleave="hover = 0"
  >
    <button
      v-for="star in 5"
      :key="star"
      type="button"
      role="radio"
      class="star-btn"
      :aria-checked="modelValue === star"
      :aria-label="$t('review.stars', { count: star })"
      :tabindex="(modelValue || 1) === star ? 0 : -1"
      @mouseenter="hover = star"
      @click="emit('update:modelValue', star === modelValue ? null : star)"
      @keydown.right.prevent="emit('update:modelValue', Math.min(5, (modelValue || 0) + 1))"
      @keydown.left.prevent="emit('update:modelValue', Math.max(1, (modelValue || 2) - 1))"
    >
      <i class="bi" :class="star <= (hover || modelValue || 0) ? 'bi-star-fill' : 'bi-star'" aria-hidden="true"></i>
    </button>
  </div>

  <!-- Mode affichage -->
  <span v-else class="star-rating d-inline-flex" role="img" :aria-label="$t('review.ratingValue', { count: modelValue || 0 })">
    <i v-for="star in 5" :key="star" class="bi" :class="star <= Math.round(modelValue || 0) ? 'bi-star-fill' : 'bi-star'" aria-hidden="true"></i>
  </span>
</template>

<script lang="ts" setup>
// Repris de better-watchlist-prive (app/components/StarRating.vue)
defineProps<{
  modelValue: number | null
  editable?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

const hover = ref(0)
</script>

<style lang="scss" scoped>
.star-rating {
  font-size: 0.95rem;
  gap: 0.15rem;
  color: var(--bw-star);
}

.star-btn {
  background: none;
  border: none;
  padding: 0.15rem;
  font-size: 2rem;
  color: var(--bw-star);
  line-height: 1;
  border-radius: 0.4rem;
  transition: transform 0.1s ease;

  &:hover {
    transform: scale(1.12);
  }
}
</style>
