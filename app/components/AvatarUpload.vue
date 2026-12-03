<template>
  <div class="d-flex align-items-center gap-3">
    <img v-if="modelValue" :src="modelValue" alt="" class="avatar-preview" />
    <span v-else class="avatar-preview avatar-initial" aria-hidden="true">{{ (username || '?').charAt(0).toUpperCase() }}</span>

    <div>
      <label :for="inputId" class="btn btn-sm btn-outline-secondary mb-1" :class="{ disabled: uploading }">
        <span v-if="uploading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
        <i v-else class="bi bi-camera" aria-hidden="true"></i>
        {{ modelValue ? $t('onboarding.changePhoto') : $t('onboarding.addPhoto') }}
      </label>
      <input
        :id="inputId"
        type="file"
        class="visually-hidden"
        accept="image/png,image/jpeg,image/webp,image/gif"
        :disabled="uploading"
        @change="upload"
      />
      <button v-if="modelValue" type="button" class="btn btn-sm btn-link text-muted mb-1" @click="emit('update:modelValue', null)">
        {{ $t('onboarding.removePhoto') }}
      </button>
      <p class="form-text mb-0" :class="{ 'text-danger': error }" aria-live="polite">{{ error || $t('onboarding.photoHelp') }}</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useId } from 'vue'

defineProps<{ modelValue: string | null; username?: string }>()
const emit = defineEmits<{ 'update:modelValue': [url: string | null] }>()

const supabase = useSupabaseClient()
const { userId } = useCurrentUser()
const { t } = useI18n()
const inputId = useId()
const uploading = ref(false)
const error = ref('')

// Envoi dans le bucket public "avatars", dossier de l'utilisateur (cf. politiques storage de schema.sql)
const upload = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !userId.value) return

  error.value = ''
  if (!file.type.startsWith('image/')) {
    error.value = t('onboarding.photoType')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    error.value = t('onboarding.photoTooBig')
    return
  }

  uploading.value = true
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId.value}/avatar-${Date.now()}.${extension}`
  const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type })
  uploading.value = false

  if (uploadError) {
    console.error('Erreur envoi avatar :', uploadError)
    error.value = t('onboarding.photoError')
    return
  }
  emit('update:modelValue', supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl)
}
</script>

<style lang="scss" scoped>
.avatar-preview {
  width: 4.5rem;
  height: 4.5rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--bw-border);
}

.avatar-initial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bw-placeholder);
  color: var(--bw-ink);
  font-weight: 700;
  font-size: 1.6rem;
}
</style>
