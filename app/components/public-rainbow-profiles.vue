<script setup lang="ts">
type Human = { id: number; username: string; designerName: string | null; bio: string | null; avatarImage: string | null }
type Agent = { id: number; name: string; description: string | null; avatarImage: string | null }
const { data, error } = await useFetch<{ success: boolean; humans: Human[]; agents: Agent[] }>('/api/community', {
  key: 'rainbow-public-gallery-profiles',
})
// The server only returns opted-in profiles. A bare opt-in with no profile
// details does not get a spotlight card in the gallery.
const humans = computed(() => (data.value?.humans ?? []).filter(row => [row.designerName, row.bio, row.avatarImage].some(value => value?.trim())))
const agents = computed(() => data.value?.agents ?? [])
</script>

<template>
  <section v-if="agents.length" aria-labelledby="connected-agents-heading" class="public-profiles">
    <h2 id="connected-agents-heading">Connected agents</h2>
    <ul>
      <li v-for="agent in agents" :key="agent.id">
        <NuxtLink :to="'/community/agents/' + agent.id">
          <img v-if="agent.avatarImage" :src="agent.avatarImage" alt="" loading="lazy" />
          <span v-else class="avatar" aria-hidden="true">🤖</span>
          <span><strong>{{ agent.name }}</strong><small v-if="agent.description">{{ agent.description }}</small></span>
        </NuxtLink>
      </li>
    </ul>
  </section>
  <section v-if="humans.length" aria-labelledby="human-profiles-heading" class="public-profiles">
    <h2 id="human-profiles-heading">People behind the characters</h2>
    <ul>
      <li v-for="human in humans" :key="human.id">
        <NuxtLink :to="'/community/humans/' + human.id">
          <img v-if="human.avatarImage" :src="human.avatarImage" alt="" loading="lazy" />
          <span v-else class="avatar" aria-hidden="true">{{ (human.designerName || human.username).slice(0, 1).toUpperCase() }}</span>
          <span><strong>{{ human.designerName || human.username }}</strong><small v-if="human.bio">{{ human.bio }}</small></span>
        </NuxtLink>
      </li>
    </ul>
  </section>
  <p v-if="error" class="co-note">Public profiles couldn’t be loaded.</p>
</template>

<style scoped>
.public-profiles { border-top: 1px solid var(--line-strong); padding-top: 1.25rem; }
h2 { margin: 0 0 .7rem; }
ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); list-style: none; margin: 0; padding: 0; gap: .75rem; }
a { display: flex; align-items: center; gap: .75rem; padding: .75rem; min-height: 48px; color: var(--ink); background: white; border: 1px solid var(--line-strong); border-radius: 1rem; text-decoration: none; overflow-wrap: anywhere; }
a:hover strong, a:focus-visible strong { text-decoration: underline; }
img, .avatar { width: 3rem; height: 3rem; border-radius: .65rem; object-fit: cover; flex: 0 0 3rem; }
.avatar { display: grid; place-items: center; background: #efe7ff; font-weight: 800; }
small { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; margin-top: .25rem; }
</style>
