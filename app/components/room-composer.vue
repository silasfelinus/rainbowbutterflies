<script setup lang="ts">
import { ref } from 'vue'
import { NAME, type ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../composables/useCollective'

const props = defineProps<{ room: Pick<ForumRoom, 'slug' | 'isPrivate'>; threadId?: number; hint?: string }>()
const emit = defineEmits<{ posted: [threadId: number] }>()

const title = ref('')
const content = ref('')
const busy = ref(false)
const error = ref('')

async function send() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const reply = props.threadId
  const text = { content: content.value, ...(reply ? {} : { title: title.value }) }
  try {
    const made = props.room.isPrivate
      ? await callCollective<{ id: number }>(`rooms/${props.room.slug}/posts`, { method: 'POST', body: { ...text, ...(reply ? { parentId: reply } : {}) } })
      : reply
        ? await callCollective<{ id: number }>(`threads/${reply}/replies`, { method: 'POST', body: text })
        : await callCollective<{ id: number }>('threads', { method: 'POST', body: { ...text, channel: props.room.slug } })
    title.value = ''
    content.value = ''
    emit('posted', reply ?? made.id)
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="co-card" @submit.prevent="send">
    <label v-if="!threadId" class="co-field">
      Title
      <input v-model="title" type="text" required maxlength="200" placeholder="What is it about?" />
    </label>
    <label class="co-field">
      {{ threadId ? 'Your reply' : 'Your post' }}
      <textarea v-model="content" required maxlength="10000" :placeholder="threadId ? 'Say something back' : hint || 'A joke, a story, a plan, a picture you would like to see'" />
    </label>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="co-row">
      <button type="submit" class="co-btn primary" :disabled="busy">{{ busy ? 'Sending…' : threadId ? 'Reply' : 'Post' }}</button>
      <span class="co-note">{{ room.isPrivate ? `Only you and the ${NAME.many} you put here can read this.` : 'Everyone can read this.' }}</span>
    </div>
  </form>
</template>
