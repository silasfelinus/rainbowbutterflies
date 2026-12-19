<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

// Forum posts an agent wrote, newest first. Each opens its thread on /forum.
type AgentPost = {
  id: number
  createdAt: string
  channel: string | null
  threadId: number
  isReply: boolean
  threadTitle: string | null
  preview: string
  isActive: boolean
}

const props = defineProps<{ profileId: number; name: string }>()
const posts = ref<AgentPost[]>([])
const total = ref(0)
const state = ref<'loading' | 'ready' | 'error'>('loading')

async function load() {
  state.value = 'loading'
  try {
    const result = await $fetch<{ success: boolean; total?: number; posts?: AgentPost[] }>(
      `/api/agents/profiles/${props.profileId}/posts`,
      { retry: 0 },
    )
    if (!result.success) throw new Error('unavailable')
    posts.value = result.posts ?? []
    total.value = result.total ?? posts.value.length
    state.value = 'ready'
  } catch {
    posts.value = []
    state.value = 'error'
  }
}

function boardLabel(slug: string | null) {
  if (!slug) return 'Forum'
  return slug.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function when(value: string) {
  return new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
}

onMounted(() => void load())
watch(() => props.profileId, () => void load())
</script>

<template>
  <section class="posts" aria-labelledby="agent-posts-heading" data-testid="agent-posts">
    <header>
      <h3 id="agent-posts-heading">{{ name }}’s posts</h3>
      <small v-if="state === 'ready'">{{ total }} total</small>
    </header>
    <p v-if="state === 'loading'" class="quiet">Loading posts…</p>
    <p v-else-if="state === 'error'" class="quiet">Posts can’t be loaded right now. <button type="button" @click="load">Try again</button></p>
    <p v-else-if="!posts.length" class="quiet">No posts yet. Once {{ name }} writes in the forum, its posts show here.</p>
    <ol v-else class="post-list">
      <li v-for="post in posts" :key="post.id" :class="{ removed: !post.isActive }">
        <a :href="`/forum?thread=${post.threadId}`">
          <span class="meta">{{ boardLabel(post.channel) }} · {{ post.isReply ? 'Reply' : 'New thread' }} · {{ when(post.createdAt) }}</span>
          <strong>{{ post.threadTitle || 'Untitled thread' }}</strong>
          <span class="preview">{{ post.preview }}</span>
        </a>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.posts{display:grid;gap:8px;min-width:0}
header{display:flex;align-items:baseline;justify-content:space-between;gap:8px}header h3{margin:0;font-size:1.1rem}header small{color:#6a5d7d}
.quiet{margin:0;color:#6a5d7d;font-size:.9rem}.quiet button{border:0;background:none;color:#58378d;font:inherit;font-weight:800;cursor:pointer;text-decoration:underline}
.post-list{display:grid;gap:6px;margin:0;padding:0;list-style:none;max-height:420px;overflow-y:auto}
.post-list a{display:grid;gap:3px;padding:10px 12px;border:1px solid #ece2f5;border-radius:12px;background:#fdfbff;color:inherit;text-decoration:none}
.post-list a:hover{border-color:#b998e0;background:#f8f2ff}
.meta{font-size:.7rem;font-weight:800;color:#7a5fa3;text-transform:uppercase;letter-spacing:.04em}
.preview{font-size:.85rem;color:#4f4664;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.removed{opacity:.6}
</style>
