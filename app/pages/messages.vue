<!-- pages/messages.vue -->
<template>
  <div class="container page-container">
    <header class="page-toolbar">
      <div>
        <h1 class="page-title mb-0">{{ $t('messages.title') }}</h1>
        <p class="page-subtitle text-muted mt-1 mb-0">{{ $t('messages.subtitle') }}</p>
      </div>

      <NuxtLinkLocale to="/contacts" class="btn btn-sm btn-outline-secondary rounded-pill">
        <i class="bi bi-plus-lg" aria-hidden="true"></i>
        {{ $t('messages.newChat') }}
      </NuxtLinkLocale>
    </header>

    <div class="row g-3">
      <!-- COLONNE GAUCHE : Liste des conversations -->
      <div class="col-12 col-lg-4" :class="{ 'd-none d-lg-block': activePeer }">
        <div class="card chat-panel">
          <div class="card-header bg-white border-bottom p-3">
            <label for="conv-filter" class="visually-hidden">{{ $t('messages.filterPlaceholder') }}</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
              <input
                id="conv-filter"
                v-model="filterQuery"
                type="search"
                class="form-control"
                :placeholder="$t('messages.filterPlaceholder')"
              />
            </div>
          </div>

          <div class="card-body p-0 overflow-auto flex-grow-1">
            <div v-if="loadingConversations" class="p-3 d-flex flex-column gap-2" aria-busy="true">
              <div v-for="n in 5" :key="n" class="skeleton" style="height: 3.5rem;"></div>
            </div>

            <div v-else-if="!filteredConversations.length" class="p-4 text-center text-muted small">
              <i class="bi bi-chat-dots fs-2 d-block mb-2" aria-hidden="true"></i>
              <p class="mb-2">{{ $t('messages.emptyList') }}</p>
              <NuxtLinkLocale to="/contacts" class="btn btn-sm btn-primary rounded-pill">
                {{ $t('messages.findContact') }}
              </NuxtLinkLocale>
            </div>

            <div v-else class="list-group list-group-flush">
              <button
                v-for="conv in filteredConversations"
                :key="conv.peer.id"
                type="button"
                class="list-group-item list-group-item-action d-flex align-items-center gap-3 py-3"
                :class="{ 'active-conv': activePeer?.id === conv.peer.id }"
                @click="selectConversation(conv.peer)"
              >
                <img
                  v-if="conv.peer.avatar_url"
                  :src="conv.peer.avatar_url"
                  :alt="conv.peer.username"
                  class="chat-avatar"
                />
                <span v-else class="chat-avatar chat-initial" aria-hidden="true">
                  {{ conv.peer.username.charAt(0).toUpperCase() }}
                </span>

                <div class="flex-grow-1 min-w-0 text-start">
                  <div class="d-flex justify-content-between align-items-center gap-2">
                    <strong class="text-truncate">{{ conv.peer.username }}</strong>
                    <span v-if="conv.unreadCount > 0" class="badge rounded-pill bg-dark">
                      {{ conv.unreadCount }}
                    </span>
                  </div>
                  <p class="small text-muted text-truncate mb-0">
                    <span v-if="conv.lastMessage.sender_id === userId">{{ $t('messages.youPrefix') }} </span>
                    {{ conv.lastMessage.content }}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- COLONNE DROITE : Fil de discussion -->
      <div class="col-12 col-lg-8" :class="{ 'd-none d-lg-block': !activePeer }">
        <div v-if="!activePeer" class="card chat-panel empty-state d-flex align-items-center justify-content-center p-5 text-center">
          <div>
            <i class="bi bi-send fs-1 text-muted d-block mb-2" aria-hidden="true"></i>
            <h2 class="h5">{{ $t('messages.selectTitle') }}</h2>
            <p class="text-muted small mb-0">{{ $t('messages.selectHint') }}</p>
          </div>
        </div>

        <div v-else class="card chat-panel">
          <!-- En-tête du destinataire -->
          <div class="card-header bg-white border-bottom d-flex align-items-center justify-content-between py-2 px-3">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <button
                type="button"
                class="btn btn-icon btn-light d-lg-none"
                :aria-label="$t('messages.back')"
                @click="closeConversation"
              >
                <i class="bi bi-arrow-left" aria-hidden="true"></i>
              </button>

              <img
                v-if="activePeer.avatar_url"
                :src="activePeer.avatar_url"
                :alt="activePeer.username"
                class="chat-avatar"
              />
              <span v-else class="chat-avatar chat-initial" aria-hidden="true">
                {{ activePeer.username.charAt(0).toUpperCase() }}
              </span>

              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2">
                  <strong class="text-truncate">{{ activePeer.username }}</strong>
                  <span v-if="activePeer.is_professional" class="badge badge-pro small">Pro</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Zone des messages -->
          <div
            ref="threadEl"
            class="card-body overflow-auto d-flex flex-column gap-3 flex-grow-1 p-3"
            @scroll.passive="onThreadScroll"
          >
            <div v-if="loadingThread" class="text-center text-muted my-auto">
              <div class="spinner-border spinner-border-sm" role="status"></div>
            </div>

            <div v-else-if="!messages.length" class="text-center text-muted small my-auto">
              {{ $t('messages.startPrompt', { username: activePeer.username }) }}
            </div>

            <div
              v-for="msg in messages"
              :key="msg.id"
              class="d-flex flex-column"
              :class="msg.sender_id === userId ? 'align-items-end' : 'align-items-start'"
            >
              <div class="msg-bubble px-3 py-2" :class="msg.sender_id === userId ? 'mine' : 'theirs'">
                <p class="mb-1 text-pre-line">{{ msg.content }}</p>
                <div class="d-flex align-items-center justify-content-end gap-1 msg-meta">
                  <span>{{ formatTime(msg.created_at) }}</span>
                  <i
                    v-if="msg.sender_id === userId"
                    class="bi"
                    :class="msg.read_at ? 'bi-check2-all' : 'bi-check2'"
                    :aria-label="msg.read_at ? $t('messages.read') : $t('messages.sent')"
                  ></i>
                </div>
              </div>

              <!-- Réactions émojis -->
              <div class="d-flex align-items-center gap-1 mt-1 flex-wrap">
                <button
                  v-for="(group, emoji) in groupReactions(msg.reactions)"
                  :key="emoji"
                  type="button"
                  class="reaction-chip"
                  :class="{ active: group.mine }"
                  @click="toggleReaction(msg.id, String(emoji))"
                >
                  <span>{{ emoji }}</span>
                  <span class="small">{{ group.count }}</span>
                </button>

                <div class="dropdown">
                  <button
                    type="button"
                    class="reaction-chip text-muted"
                    :aria-label="$t('messages.addReaction')"
                    @click.stop="openQuickBar($event, msg.id)"
                  >
                    <i class="bi bi-emoji-smile" aria-hidden="true"></i>
                  </button>
                  <div
                    class="dropdown-menu p-1 shadow-sm"
                    data-bs-popper="static"
                    :class="{ show: pickerMessageId === msg.id, 'p-2': showFullPicker }"
                    @click.stop
                  >
                    <!-- Barre rapide cinéma + bouton '+' -->
                    <div class="d-flex align-items-center gap-1" :class="{ 'mb-2': showFullPicker }">
                      <button
                        v-for="em in EMOJIS"
                        :key="em"
                        type="button"
                        class="btn btn-sm btn-ghost px-2"
                        @click="onPickEmoji(msg.id, em)"
                      >
                        {{ em }}
                      </button>
                      <button
                        v-if="!showFullPicker"
                        type="button"
                        class="btn btn-sm btn-light rounded-circle px-2"
                        :aria-label="$t('messages.addReaction')"
                        @click="openFullPicker($event)"
                      >
                        <i class="bi bi-plus-lg" aria-hidden="true"></i>
                      </button>
                    </div>

                    <!-- Sélecteur complet (uniquement après clic sur '+') -->
                    <ClientOnly>
                      <EmojiPicker
                        v-if="pickerMessageId === msg.id && showFullPicker"
                        :native="true"
                        :disable-skin-tones="true"
                        @select="(emoji: any) => onPickEmoji(msg.id, emoji.i)"
                      />
                    </ClientOnly>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Champ d'envoi -->
          <form class="card-footer bg-white border-top p-3 d-flex gap-2" @submit.prevent="onSend">
            <label for="chat-draft" class="visually-hidden">{{ $t('messages.inputPlaceholder') }}</label>
            <input
              id="chat-draft"
              v-model="draft"
              type="text"
              class="form-control rounded-pill"
              :placeholder="$t('messages.inputPlaceholder')"
              autocomplete="off"
              @focus="onAcknowledgePeer"
            />
            <button type="submit" class="btn btn-primary rounded-pill px-4" :disabled="!draft.trim() || sending">
              <i class="bi bi-send" aria-hidden="true"></i>
              <span class="d-none d-sm-inline">{{ $t('messages.send') }}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import EmojiPicker from 'vue3-emoji-picker'
import 'vue3-emoji-picker/css'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { userId } = useCurrentUser()
const { markMessageNotificationsFrom } = useNotifications()
const {
  conversations,
  activePeer,
  messages,
  loadingConversations,
  loadingThread,
  sending,
  loadConversations,
  openConversation,
  sendMessage,
  toggleReaction,
  subscribeMessages
} = useMessages()

useHead({ title: () => t('messages.title') })

const EMOJIS = ['🎬', '🍿', '❤️', '😂', '👏', '🔥']
const filterQuery = ref('')
const draft = ref('')
const pickerMessageId = ref<string | null>(null)
const showFullPicker = ref(false)
const threadEl = ref<HTMLElement | null>(null)
let realtimeChannel: any = null

const filteredConversations = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  if (!q) return conversations.value
  return conversations.value.filter(c => c.peer.username.toLowerCase().includes(q))
})

const onAcknowledgePeer = () => {
  if (activePeer.value?.id) markMessageNotificationsFrom(activePeer.value.id)
}

const onThreadScroll = () => {
  if (!threadEl.value || !activePeer.value?.id) return
  const { scrollTop, clientHeight, scrollHeight } = threadEl.value
  if (scrollTop + clientHeight >= scrollHeight - 24) {
    markMessageNotificationsFrom(activePeer.value.id)
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
}

const selectConversation = async (peer: any) => {
  router.replace({ query: { with: peer.id } })
  await openConversation(peer)
  await scrollToBottom()
}

const closeConversation = () => {
  activePeer.value = null
  router.replace({ query: {} })
}

const onSend = async () => {
  const text = draft.value
  draft.value = ''
  const ok = await sendMessage(text)
  if (ok) await scrollToBottom()
  else draft.value = text
}

const scrollMenuIntoView = async (triggerEl: HTMLElement | null) => {
  await nextTick()
  const menu = triggerEl?.closest('.dropdown')?.querySelector('.dropdown-menu') as HTMLElement | null
  menu?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

const openQuickBar = async (event: MouseEvent, messageId: string) => {
  if (pickerMessageId.value === messageId) {
    pickerMessageId.value = null
    showFullPicker.value = false
    return
  }
  showFullPicker.value = false
  pickerMessageId.value = messageId
  await scrollMenuIntoView(event.currentTarget as HTMLElement)
}

const openFullPicker = async (event: MouseEvent) => {
  showFullPicker.value = true
  await scrollMenuIntoView(event.currentTarget as HTMLElement)
}

const onPickEmoji = async (messageId: string, emoji: string) => {
  pickerMessageId.value = null
  showFullPicker.value = false
  await toggleReaction(messageId, emoji)
}

const groupReactions = (reactions: Array<{ emoji_code: string; user_id: string }> = []) => {
  const groups: Record<string, { count: number; mine: boolean }> = {}
  for (const r of reactions) {
    const code = r.emoji_code
    const current = groups[code] ?? { count: 0, mine: false }
    current.count += 1
    if (r.user_id === userId.value) current.mine = true
    groups[code] = current
  }
  return groups
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

watch(() => messages.value.length, scrollToBottom)

watch(() => route.query.with, async (peerId) => {
  if (peerId && typeof peerId === 'string') {
    await openConversation(peerId)
    await scrollToBottom()
  }
}, { immediate: true })

const onDocClick = () => {
  pickerMessageId.value = null
  showFullPicker.value = false
}

onMounted(async () => {
  document.addEventListener('click', onDocClick)
  await loadConversations()
  realtimeChannel = subscribeMessages()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  if (realtimeChannel) realtimeChannel.unsubscribe()
})
</script>

<style lang="scss" scoped>
.chat-panel {
  height: 70vh;
  min-height: 460px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chat-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--bw-border);
}

.chat-initial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bw-ink);
  font-weight: 700;
}

.active-conv {
  background-color: var(--bw-surface-2) !important;
  border-left: 3px solid var(--bw-ink);
}

.msg-bubble {
  max-width: 75%;
  border-radius: 1rem;
  word-break: break-word;

  &.mine {
    background: var(--bw-ink);
    color: #fff;
    border-bottom-right-radius: 0.25rem;
  }

  &.theirs {
    background: var(--bw-bg);
    color: var(--bw-ink);
    border: 1px solid var(--bw-border);
    border-bottom-left-radius: 0.25rem;
  }
}

.msg-meta {
  font-size: 0.68rem;
  opacity: 0.7;
}

.reaction-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  border: 1px solid var(--bw-border);
  background: #fff;
  font-size: 0.8rem;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover {
    border-color: var(--bw-border-strong);
  }

  &.active {
    background: var(--bw-accent-soft);
    border-color: var(--bw-ink);
    font-weight: 600;
  }
}
</style>