<template>
  <article class="card mb-3 post-card" :aria-label="ariaLabel">
    <div class="card-body p-3 p-sm-4">
      <!-- En-tête : auteur + date (+ mention "a partagé") -->
      <header class="d-flex align-items-center gap-2 mb-3">
        <UserAvatar :profile="post.author" :size="40" />
        <div class="small flex-grow-1 min-w-0">
          <div class="d-flex flex-wrap align-items-center gap-1">
            <NuxtLinkLocale :to="{ path: '/contacts', query: { q: post.author?.username } }" class="fw-semibold text-body-emphasis">
              {{ post.author?.username }}
            </NuxtLinkLocale>
            <span v-if="post.author?.is_professional" class="badge badge-pro">Pro</span>
            <span v-if="post.shared_post_id" class="text-muted"><i class="bi bi-repeat" aria-hidden="true"></i> {{ $t('post.shared') }}</span>
          </div>
          <NuxtLinkLocale :to="`/post/${post.id}`" class="text-muted">
            <time :datetime="post.created_at" :title="formatDate(post.created_at, locale, true)">{{ formatRelative(post.created_at, locale) }}</time>
          </NuxtLinkLocale>
        </div>
        <button
          v-if="post.user_id === userId"
          type="button"
          class="btn btn-ghost btn-icon btn-sm"
          :title="$t('post.delete')"
          :aria-label="$t('post.delete')"
          @click="remove"
        >
          <i class="bi bi-trash3" aria-hidden="true"></i>
        </button>
      </header>

      <!-- Contenu : la critique (ou la critique d'origine pour un partage) -->
      <div v-if="review" :class="{ 'shared-box': post.shared_post_id }">
        <div v-if="post.shared_post_id && post.shared" class="d-flex align-items-center gap-2 small text-muted mb-2">
          <UserAvatar :profile="post.shared.author" :size="20" />
          <span class="fw-semibold">{{ post.shared.author?.username }}</span>
        </div>

        <div class="d-flex gap-3">
          <NuxtLinkLocale v-if="review.movie && !hideMovie" :to="`/movie/${review.movie.id}`" class="flex-shrink-0 post-poster" tabindex="-1" aria-hidden="true">
            <img v-if="review.movie.poster_path" :src="posterUrl(review.movie.poster_path, 'w154') || ''" alt="" class="poster-img" loading="lazy" />
            <span v-else class="poster-img poster-empty"><i class="bi bi-film" aria-hidden="true"></i></span>
          </NuxtLinkLocale>

          <div class="flex-grow-1 min-w-0">
            <NuxtLinkLocale v-if="review.movie && !hideMovie" :to="`/movie/${review.movie.id}`" class="text-body-emphasis">
              <h3 class="post-title mb-1">
                {{ movieTitle(review.movie, locale) }}
                <span v-if="review.movie.release_year" class="post-year text-muted">{{ review.movie.release_year }}</span>
              </h3>
            </NuxtLinkLocale>

            <div class="d-flex align-items-center flex-wrap gap-2 mb-2">
              <StarRating v-if="review.rating" :model-value="review.rating" />
              <ReviewTypeBadge :type="review.review_type" />
              <span v-if="review.watch_date" class="small text-muted">
                <i class="bi bi-eye" aria-hidden="true"></i> {{ $t('post.watchedOn', { date: formatDate(review.watch_date, locale) }) }}
              </span>
            </div>

            <p v-if="review.review_text" class="mb-0 text-pre-line review-text" :class="{ clamped: !expanded && isLong }">{{ review.review_text }}</p>
            <button v-if="isLong" type="button" class="btn btn-link btn-sm p-0" :aria-expanded="expanded" @click="expanded = !expanded">
              {{ expanded ? $t('post.readLess') : $t('post.readMore') }}
            </button>
          </div>
        </div>
      </div>
      <p v-else class="text-muted fst-italic mb-0"><i class="bi bi-eye-slash" aria-hidden="true"></i> {{ $t('post.unavailable') }}</p>

      <!-- Actions -->
      <footer class="d-flex flex-wrap align-items-center gap-1 mt-3 pt-3 border-top">
        <button
          type="button"
          class="btn btn-sm action-btn"
          :class="{ liked: myLike }"
          :aria-pressed="!!myLike"
          :aria-label="$t('post.likeLabel', { count: likes.length })"
          @click="toggleLike"
        >
          <i class="bi" :class="myLike ? 'bi-heart-fill' : 'bi-heart'" aria-hidden="true"></i>
          <span>{{ likes.length }}</span>
        </button>

        <button
          type="button"
          class="btn btn-sm action-btn"
          :aria-expanded="commentsOpen"
          :aria-controls="`comments-${post.id}`"
          :aria-label="$t('post.commentsLabel', { count: comments.length })"
          @click="toggleComments"
        >
          <i class="bi bi-chat" aria-hidden="true"></i>
          <span>{{ comments.length }}</span>
        </button>

        <button v-if="canShare" type="button" class="btn btn-sm action-btn" :class="{ shared }" :disabled="shared" @click="share">
          <i class="bi bi-repeat" aria-hidden="true"></i>
          <span>{{ shared ? $t('post.sharedDone') : $t('post.share') }}</span>
        </button>

        <!-- Réactions émoji -->
        <div class="d-flex flex-wrap gap-1 ms-sm-auto align-items-center">
          <button
            v-for="(group, emoji) in reactionGroups"
            :key="emoji"
            type="button"
            class="chip chip-sm"
            :aria-pressed="group.mine"
            :aria-label="$t('post.reactionLabel', { emoji, count: group.count })"
            @click="toggleReaction(String(emoji))"
          >
            {{ emoji }} {{ group.count }}
          </button>
          <div ref="pickerWrapper" class="position-relative">
            <button
              type="button"
              class="btn btn-sm action-btn"
              :aria-expanded="pickerOpen"
              :aria-label="$t('post.react')"
              :title="$t('post.react')"
              @click="pickerOpen = !pickerOpen"
            >
              <i class="bi bi-emoji-smile" aria-hidden="true"></i>
              <i class="bi bi-plus small" aria-hidden="true"></i>
            </button>
            <div v-if="pickerOpen" class="emoji-picker" role="menu" @keydown.esc="pickerOpen = false">
              <button
                v-for="emoji in EMOJIS"
                :key="emoji"
                type="button"
                role="menuitem"
                class="emoji-option"
                @click="toggleReaction(emoji); pickerOpen = false"
              >
                {{ emoji }}
              </button>
            </div>
          </div>
        </div>
      </footer>

      <p v-if="actionError" class="small text-danger mt-2 mb-0" role="alert">{{ actionError }}</p>

      <!-- Commentaires -->
      <section v-if="commentsOpen" :id="`comments-${post.id}`" class="mt-3" :aria-label="$t('post.comments')">
        <p v-if="!comments.length" class="small text-muted mb-2">{{ $t('post.noComments') }}</p>
        <div v-for="comment in comments" :key="comment.id" class="d-flex gap-2 mb-2 small">
          <UserAvatar :profile="comment.author" :size="28" />
          <div class="comment-bubble flex-grow-1">
            <div class="d-flex flex-wrap align-items-baseline gap-2">
              <span class="fw-semibold text-body-emphasis">{{ comment.author?.username }}</span>
              <time class="text-muted comment-date" :datetime="comment.created_at">{{ formatRelative(comment.created_at, locale) }}</time>
            </div>
            <p class="mb-0 text-pre-line">{{ comment.content }}</p>
          </div>
          <button
            v-if="comment.user_id === userId"
            type="button"
            class="btn btn-ghost btn-sm btn-icon align-self-start"
            :aria-label="$t('post.deleteComment')"
            :title="$t('post.deleteComment')"
            @click="removeComment(comment)"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <form class="d-flex gap-2 mt-2" @submit.prevent="addComment">
          <label :for="`comment-${post.id}`" class="visually-hidden">{{ $t('post.commentPlaceholder') }}</label>
          <input
            :id="`comment-${post.id}`"
            ref="commentInput"
            v-model="newComment"
            class="form-control form-control-sm"
            maxlength="1000"
            :placeholder="$t('post.commentPlaceholder')"
          />
          <button type="submit" class="btn btn-sm btn-primary" :disabled="!newComment.trim() || sending" :aria-label="$t('post.send')">
            <i class="bi bi-send" aria-hidden="true"></i>
          </button>
        </form>
      </section>
    </div>
  </article>
</template>

<script lang="ts" setup>
// Repris de better-watchlist-prive (app/components/PostCard.vue), sans toasts ni pages de profil
const props = withDefaults(defineProps<{ post: any; hideMovie?: boolean; startWithComments?: boolean }>(), {
  hideMovie: false,
  startWithComments: false
})
const emit = defineEmits<{ deleted: [postId: string]; shared: [] }>()

const { t, locale } = useI18n()
const { userId } = useCurrentUser()
const { addInteraction, removeInteraction, sharePost, deletePost } = usePosts()

const EMOJIS = ['😂', '😍', '🔥', '😮', '😢', '👏']

// Copie locale : l'affichage se met à jour sans recharger le fil
const interactions = ref<any[]>([...(props.post.interactions || [])])
const commentsOpen = ref(props.startWithComments)
const commentInput = ref<HTMLInputElement | null>(null)
const pickerOpen = ref(false)
const pickerWrapper = ref<HTMLElement | null>(null)
const newComment = ref('')
const sending = ref(false)
const shared = ref(false)
const expanded = ref(false)
const actionError = ref('')

const review = computed(() => props.post.shared_post_id ? props.post.shared?.movie_log : props.post.movie_log)
const isLong = computed(() => (review.value?.review_text?.length || 0) > 320)

const ariaLabel = computed(() => t('post.ariaLabel', {
  user: props.post.author?.username,
  movie: review.value?.movie ? movieTitle(review.value.movie, locale.value) : ''
}))

const likes = computed(() => interactions.value.filter(i => i.interaction_type === 'LIKE'))
const myLike = computed(() => likes.value.find(i => i.user_id === userId.value))
const comments = computed(() => interactions.value.filter(i => i.interaction_type === 'COMMENT'))

const reactionGroups = computed(() => {
  const groups: Record<string, { count: number; mine: boolean }> = {}
  interactions.value
    .filter(i => i.interaction_type === 'REACTION')
    .forEach((i) => {
      const group = groups[i.emoji_code] ?? { count: 0, mine: false }
      group.count++
      if (i.user_id === userId.value) group.mine = true
      groups[i.emoji_code] = group
    })
  return groups
})

// On ne partage pas sa propre critique
const canShare = computed(() => {
  const originalAuthor = props.post.shared_post_id ? props.post.shared?.user_id : props.post.user_id
  return !!review.value && originalAuthor !== userId.value
})

const fail = (error: unknown) => {
  console.error(error)
  actionError.value = t('post.error')
}

const onDocumentClick = (e: MouseEvent) => {
  if (pickerWrapper.value && !pickerWrapper.value.contains(e.target as Node)) pickerOpen.value = false
}
onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))

const toggleComments = async () => {
  commentsOpen.value = !commentsOpen.value
  if (commentsOpen.value) {
    await nextTick()
    commentInput.value?.focus()
  }
}

const toggleLike = async () => {
  actionError.value = ''
  if (myLike.value) {
    const like = myLike.value
    interactions.value = interactions.value.filter(i => i.id !== like.id)
    const { error } = await removeInteraction(like.id)
    if (error) {
      interactions.value.push(like)
      fail(error)
    }
  } else {
    const { data, error } = await addInteraction(props.post.id, 'LIKE')
    if (data) interactions.value.push(data)
    if (error) fail(error)
  }
}

const toggleReaction = async (emoji: string) => {
  actionError.value = ''
  const mine = interactions.value.find(i => i.interaction_type === 'REACTION' && i.emoji_code === emoji && i.user_id === userId.value)
  if (mine) {
    interactions.value = interactions.value.filter(i => i.id !== mine.id)
    const { error } = await removeInteraction(mine.id)
    if (error) {
      interactions.value.push(mine)
      fail(error)
    }
  } else {
    const { data, error } = await addInteraction(props.post.id, 'REACTION', emoji)
    if (data) interactions.value.push(data)
    if (error) fail(error)
  }
}

const addComment = async () => {
  const content = newComment.value.trim()
  if (!content) return
  actionError.value = ''
  sending.value = true
  const { data, error } = await addInteraction(props.post.id, 'COMMENT', content)
  sending.value = false
  if (error || !data) return fail(error)
  interactions.value.push(data)
  newComment.value = ''
}

const removeComment = async (comment: any) => {
  if (!window.confirm(t('post.confirmDeleteComment'))) return
  actionError.value = ''
  interactions.value = interactions.value.filter(i => i.id !== comment.id)
  const { error } = await removeInteraction(comment.id)
  if (error) {
    interactions.value.push(comment)
    fail(error)
  }
}

const share = async () => {
  actionError.value = ''
  const { error } = await sharePost(props.post)
  if (error) return fail(error)
  shared.value = true
  emit('shared')
}

const remove = async () => {
  if (!window.confirm(t('post.confirmDelete'))) return
  const { error } = await deletePost(props.post.id)
  if (error) return fail(error)
  emit('deleted', props.post.id)
}
</script>

<style lang="scss" scoped>
.post-poster {
  width: 80px;

  @media (min-width: 576px) {
    width: 110px;
  }
}

.poster-img {
  display: block;
  width: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  border-radius: var(--bw-poster-radius);
}

.poster-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bs-secondary-color);
  font-size: 1.5rem;
}

.min-w-0 {
  min-width: 0;
}

.post-title {
  font-size: 1.05rem;
  font-weight: 600;
}

.post-year {
  font-size: 0.8rem;
  font-weight: 400;
  margin-left: 0.15rem;
}

.shared-box {
  border: 1px solid var(--bw-border);
  border-radius: 0.75rem;
  padding: 0.9rem;
  background: var(--bw-surface-2);
}

.review-text {
  line-height: 1.6;

  &.clamped {
    display: -webkit-box;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.action-btn {
  --bs-btn-color: var(--bs-secondary-color);
  --bs-btn-hover-color: var(--bw-ink);
  --bs-btn-hover-bg: var(--bw-surface-hover);
  --bs-btn-border-color: transparent;
  --bs-btn-disabled-border-color: transparent;
  border-radius: 999px;
  font-weight: 600;

  &.liked {
    color: #dc2626;
  }

  &.shared {
    color: var(--bw-accent);
  }
}

.chip-sm {
  padding: 0.15rem 0.55rem;
  font-size: 0.8rem;
}

.emoji-picker {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  z-index: 10;
  display: flex;
  gap: 0.15rem;
  padding: 0.35rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid var(--bw-border);
  box-shadow: var(--bw-shadow);
}

.emoji-option {
  border: none;
  background: none;
  font-size: 1.25rem;
  width: 2.2rem;
  height: 2.2rem;
  border-radius: 50%;
  transition: transform 0.1s ease, background 0.1s ease;

  &:hover {
    transform: scale(1.2);
    background: var(--bw-surface-hover);
  }
}

.comment-bubble {
  background: var(--bw-surface-2);
  border-radius: 0.75rem;
  padding: 0.45rem 0.75rem;
}

.comment-date {
  font-size: 0.72rem;
}
</style>
