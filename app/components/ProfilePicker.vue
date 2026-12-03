<template>
  <div>
    <label :for="inputId" class="form-label">{{ $t('profilePicker.label') }}</label>
    <input
      :id="inputId"
      ref="searchInput"
      v-model.trim="query"
      type="search"
      class="form-control"
      maxlength="30"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      :aria-describedby="`${inputId}-help`"
      @keydown.enter.prevent
    />
    <p :id="`${inputId}-help`" class="form-text">{{ $t('profilePicker.help') }}</p>
    <p v-if="searching" class="small text-muted mb-2" role="status">{{ $t('profilePicker.searching') }}</p>
    <p v-else-if="failed" class="small text-danger mb-2" role="alert">{{ $t('profilePicker.error') }}</p>
    <p v-else-if="query.length >= 2 && !options.length" class="small text-muted mb-2" role="status">
      {{ $t('profilePicker.empty') }}
    </p>
    <template v-else-if="options.length">
      <p v-if="query.length < 2" class="small fw-semibold mb-2">{{ suggestionsLabel || $t('profilePicker.suggestions') }}</p>
      <ul class="list-group mb-2">
        <li v-for="profile in options" :key="profile.id" class="list-group-item p-0">
          <button type="button" class="list-group-item-action border-0 d-flex align-items-center gap-2 text-start py-2 px-3" @click="select(profile)">
            <img
              v-if="profile.avatar_url"
              :src="profile.avatar_url"
              alt=""
              width="28"
              height="28"
              class="rounded-circle object-fit-cover"
              loading="lazy"
              referrerpolicy="no-referrer"
            />
            <span v-else class="avatar-placeholder rounded-circle" aria-hidden="true">{{ profile.username.charAt(0).toUpperCase() }}</span>
            <span class="text-break">{{ profile.username }}</span>
          </button>
        </li>
      </ul>
    </template>
    <ul v-if="selected.length" class="list-unstyled d-flex flex-wrap gap-2 mb-0" :aria-label="$t('profilePicker.selected')">
      <li v-for="profile in selected" :key="profile.id">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-pill"
          :aria-label="$t('profilePicker.remove', { name: profile.username })"
          @click="selected = selected.filter(item => item.id !== profile.id)"
        >
          {{ profile.username }} <i class="bi bi-x" aria-hidden="true"></i>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { SelectableProfile } from '~/types/profile'

const props = withDefaults(defineProps<{ excludedIds?: string[]; suggestions?: SelectableProfile[]; suggestionsLabel?: string }>(), {
  excludedIds: () => [],
  suggestions: () => []
})
const selected = defineModel<SelectableProfile[]>({ required: true })
const supabase = useSupabaseClient()
const inputId = useId()
const searchInput = ref<HTMLInputElement | null>(null)
const query = ref('')
const results = ref<SelectableProfile[]>([])
const searching = ref(false)
const failed = ref(false)
const exclusions = computed(() => new Set([...props.excludedIds, ...selected.value.map(profile => profile.id)]))
const options = computed(() => (query.value.length >= 2 ? results.value : props.suggestions)
  .filter(profile => !exclusions.value.has(profile.id)))

watch(query, (value, _, onCleanup) => {
  results.value = []
  failed.value = false
  searching.value = value.length >= 2 && /^[A-Za-z0-9_.]+$/.test(value)
  if (!searching.value) return

  const controller = new AbortController()
  const timer = setTimeout(async () => {
    const prefix = value.replaceAll('_', '\\_')
    let request = supabase.from('profiles').select('id, username, avatar_url').ilike('username', `${prefix}%`)
    if (exclusions.value.size) request = request.not('id', 'in', `(${[...exclusions.value].join(',')})`)
    const { data, error } = await request.order('username').order('id').limit(8)
      .abortSignal(controller.signal).overrideTypes<SelectableProfile[], { merge: false }>()

    if (controller.signal.aborted) return
    results.value = data ?? []
    failed.value = !!error
    searching.value = false
  }, 250)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

const select = (profile: SelectableProfile) => {
  if (exclusions.value.has(profile.id)) return

  selected.value = [...selected.value, profile]
  searchInput.value?.focus()
}
</script>

<style scoped>
.avatar-placeholder {
  display: inline-grid;
  place-items: center;
  flex: 0 0 28px;
  height: 28px;
  background: var(--bs-secondary-bg);
}
</style>
