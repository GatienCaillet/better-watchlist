<!-- pages/contacts.vue -->
<template>
  <div class="container page-container">
    <header class="page-toolbar">
      <div>
        <h1 class="page-title mb-0">{{ $t('contacts.title') }}</h1>
        <p class="page-subtitle text-muted mt-1 mb-0">{{ $t('contacts.subtitle') }}</p>
      </div>

      <!-- Barre de recherche de membres -->
      <div class="search-box">
        <label for="contacts-search" class="visually-hidden">{{ $t('contacts.searchPlaceholder') }}</label>
        <div class="input-group">
          <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
          <input
            id="contacts-search"
            v-model="query"
            type="search"
            class="form-control"
            :placeholder="$t('contacts.searchPlaceholder')"
          />
          <button
            v-if="query"
            type="button"
            class="btn btn-outline-secondary"
            :aria-label="$t('filters.reset')"
            @click="query = ''"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </header>

    <!-- Mode Recherche : affiche les membres correspondants -->
    <section v-if="query.trim()" aria-live="polite">
      <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-3">
        <h2 class="section-title mb-0">{{ $t('contacts.searchResults') }}</h2>

        <div v-if="results.length">
          <label for="contacts-sort" class="visually-hidden">{{ $t('filters.sortLabel') }}</label>
          <select id="contacts-sort" v-model="searchSort" class="form-select filter-select">
            <option value="popular">{{ $t('contacts.sortPopular') }}</option>
            <option value="alpha">{{ $t('contacts.sortAlpha') }}</option>
          </select>
        </div>
      </div>

      <div v-if="searching" class="text-center py-5">
        <div class="spinner-border text-secondary" role="status">
          <span class="visually-hidden">{{ $t('search.loading') }}</span>
        </div>
      </div>

      <div v-else-if="!sortedResults.length" class="empty-state text-center p-5">
        <i class="bi bi-person-x fs-1 text-muted" aria-hidden="true"></i>
        <p class="text-muted mt-2 mb-0">{{ $t('contacts.noUserFound') }}</p>
      </div>

      <div v-else class="row g-3">
        <div v-for="member in sortedResults" :key="member.id" class="col-12 col-md-6 col-lg-4">
          <UserCard
            :member="member"
            :following="isFollowing(member.id)"
            :follows-you="isFollower(member.id)"
            :busy="pendingIds.has(member.id)"
            :unread-count="unreadCountFrom(member.id)"
            @toggle-follow="toggleFollow"
          />
        </div>
      </div>
    </section>

    <!-- Mode Normal : Onglets Contacts mutuels / Abonnements / Abonnés -->
    <template v-else>
      <ul class="nav nav-tabs mb-4" role="tablist">
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link"
            :class="{ active: tab === 'mutual' }"
            role="tab"
            :aria-selected="tab === 'mutual'"
            @click="tab = 'mutual'"
          >
            {{ $t('contacts.tabs.mutual') }}
            <span class="badge text-bg-secondary">{{ mutualContacts.length }}</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link"
            :class="{ active: tab === 'following' }"
            role="tab"
            :aria-selected="tab === 'following'"
            @click="tab = 'following'"
          >
            {{ $t('contacts.tabs.following') }}
            <span class="badge text-bg-secondary">{{ following.length }}</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link"
            :class="{ active: tab === 'followers' }"
            role="tab"
            :aria-selected="tab === 'followers'"
            @click="tab = 'followers'"
          >
            {{ $t('contacts.tabs.followers') }}
            <span class="badge text-bg-secondary">{{ followers.length }}</span>
          </button>
        </li>
      </ul>

      <div v-if="loadingContacts" class="row g-3" aria-busy="true">
        <div v-for="n in 6" :key="n" class="col-12 col-md-6 col-lg-4">
          <div class="skeleton" style="height: 145px;"></div>
        </div>
      </div>

      <div v-else-if="!displayedList.length" class="empty-state text-center p-5">
        <i class="bi bi-people fs-1 text-muted" aria-hidden="true"></i>
        <h2 class="h5 mt-3">{{ $t(`contacts.empty.${tab}.title`) }}</h2>
        <p class="text-muted mb-0">{{ $t(`contacts.empty.${tab}.text`) }}</p>
      </div>

      <div v-else class="row g-3">
        <div v-for="member in displayedList" :key="member.id" class="col-12 col-md-6 col-lg-4">
          <UserCard
            :member="member"
            :following="isFollowing(member.id)"
            :follows-you="isFollower(member.id)"
            :busy="pendingIds.has(member.id)"
            :unread-count="unreadCountFrom(member.id)"
            @toggle-follow="toggleFollow"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { t, locale } = useI18n()
const { unreadCountFrom } = useNotifications()
const {
  following,
  followers,
  mutualContacts,
  loadingContacts,
  pendingIds,
  loadContacts,
  isFollowing,
  isFollower,
  toggleFollow,
  searchPopularProfiles
} = useContacts()

useHead({ title: () => t('contacts.title') })

const tab = ref<'mutual' | 'following' | 'followers'>('following')
const query = ref((route.query.q as string) || '')
const searchSort = ref<'popular' | 'alpha'>('popular')
const results = ref<any[]>([])
const searching = ref(false)

const sortedResults = computed(() => {
  if (searchSort.value === 'alpha') {
    return [...results.value].sort((a, b) => a.username.localeCompare(b.username, locale.value))
  }
  return results.value
})

const displayedList = computed(() => {
  if (tab.value === 'mutual') return mutualContacts.value
  if (tab.value === 'followers') return followers.value
  return following.value
})

// Recherche avec léger debounce (250 ms) pour éviter les requêtes à chaque frappe
let timer: ReturnType<typeof setTimeout> | null = null
watch(query, (val) => {
  if (timer) clearTimeout(timer)
  if (!val.trim()) {
    results.value = []
    searching.value = false
    return
  }
  searching.value = true
  timer = setTimeout(async () => {
    results.value = await searchPopularProfiles(val, 30)
    searching.value = false
  }, 250)
}, { immediate: true })

onMounted(loadContacts)
</script>

<style lang="scss" scoped>
.search-box {
  width: 100%;
  max-width: 320px;
}
</style>