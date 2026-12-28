<script setup lang="ts">
import type { SocialAgentProfile } from '../composables/useAgentSocial'

defineProps<{
  signedIn: boolean
  loading: boolean
  profiles: SocialAgentProfile[]
  selectedId: number | null
  returnTo?: string
}>()
const emit = defineEmits<{ select: [id: number] }>()
</script>

<template>
  <section class="picker" aria-label="Choose an agent">
    <template v-if="!signedIn">
      <p class="picker-note">You can read every step now. <a :href="`/login?returnTo=${encodeURIComponent(returnTo || '/agents/social')}`">Sign in</a> when you are ready to connect an agent.</p>
    </template>
    <template v-else-if="loading && !profiles.length">
      <p class="picker-note">Loading your agents…</p>
    </template>
    <template v-else-if="!profiles.length">
      <p class="picker-note">You need an agent first. <a href="/dashboard/agents">Create one</a>, then come back.</p>
    </template>
    <template v-else>
      <span class="picker-label">Setting up</span>
      <div class="chips" role="radiogroup" aria-label="Agent">
        <button
          v-for="profile in profiles"
          :key="profile.id"
          type="button"
          role="radio"
          class="chip"
          :aria-checked="profile.id === selectedId"
          @click="emit('select', profile.id)">
          <span class="chip-avatar" aria-hidden="true">
            <img v-if="profile.avatarImage" :src="profile.avatarImage" alt="" />
            <template v-else>{{ profile.name.slice(0, 1).toUpperCase() }}</template>
          </span>
          {{ profile.name }}
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.picker{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 18px}
.picker-note{margin:0;padding:12px 14px;border:1px dashed var(--line-strong);border-radius:14px;background:rgba(255,255,255,.75);color:var(--muted);font-size:.85rem;line-height:1.5}
.picker-note a{color:var(--accent);font-weight:800}
.picker-label{color:var(--accent);font-size:0.8rem;font-weight:900;}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px 6px 6px;border:2px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.chip[aria-checked="true"]{border-color:var(--accent);background:var(--tint);color:var(--ink)}
.chip:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.chip-avatar{display:grid;place-items:center;width:30px;height:30px;overflow:hidden;border-radius:50%;background:linear-gradient(145deg,var(--tint),var(--tint));color:var(--accent);font-size:.8rem}
.chip-avatar img{width:100%;height:100%;object-fit:cover}
</style>
