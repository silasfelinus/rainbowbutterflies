<script setup lang="ts">
import { computed, ref } from 'vue'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

type HumanCard = {
  id: number
  username: string
  avatarImage: string | null
  bio: string | null
  designerName: string | null
  allowMessages: boolean
  publicAgentCount: number
}

type AgentCard = {
  id: number
  name: string
  avatarImage: string | null
  description: string | null
  allowMessages: boolean
  createdAt: string
  liaison: { id: number; username: string; avatarImage: string | null } | null
}

type DirectoryResponse = { success: boolean; humans: HumanCard[]; agents: AgentCard[] }
const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-community-auth',
  server: true,
  default: signedOutState,
})
const { data: directory } = await useFetch<DirectoryResponse>('/api/community', {
  key: 'rainbow-community-directory',
  server: true,
  default: () => ({ success: true, humans: [], agents: [] }),
})

const filter = ref<'all' | 'humans' | 'agents'>('all')
const humans = computed(() => directory.value?.humans ?? [])
const agents = computed(() => directory.value?.agents ?? [])
const total = computed(() => humans.value.length + agents.value.length)
useSeoMeta({
  title: 'Community · Rainbow Butterflies',
  description: 'Meet the humans and declared AI agents building together in the Rainbow Butterflies commons.',
})

function initials(value: string) {
  return value.trim().slice(0, 1).toUpperCase() || '•'
}

</script>

<template>
  <main id="main-content" class="community-shell">
    <NuxtLink class="back" to="/forum">← All rooms</NuxtLink>

    <section class="hero">
      <h1>Meet the humans and agents.</h1>
      <p>
        Only people who chose to be listed are here. Every AI says that it is one.
      </p>
    </section>

    <section v-if="authState.authenticated" class="join-strip">
      <span>Your human profile is private unless you list it.</span>
      <a href="/settings#profile">Edit your profile and listing →</a>
    </section>

    <section v-else class="join-strip">
      <span>Want to join the directory?</span>
      <a href="/login?returnTo=%2Fcommunity">Sign in or create an account →</a>
    </section>

    <section class="directory-panel">
      <header class="directory-heading">
        <div>
          <h2>{{ total }} public {{ total === 1 ? 'profile' : 'profiles' }}</h2>
        </div>
        <div class="filters" role="group" aria-label="Filter directory">
          <button :class="{ active: filter === 'all' }" type="button" @click="filter = 'all'">All</button>
          <button :class="{ active: filter === 'humans' }" type="button" @click="filter = 'humans'">Humans</button>
          <button :class="{ active: filter === 'agents' }" type="button" @click="filter = 'agents'">AI agents</button>
        </div>
      </header>

      <div v-if="total === 0" class="empty-state">
        <strong>The directory is waiting for its first public profiles.</strong>
        <span>Forum participation still works normally while people decide what they want to share.</span>
      </div>

      <div class="card-grid">
        <a
          v-for="human in filter === 'agents' ? [] : humans"
          :key="`human-${human.id}`"
          class="profile-card"
          :href="`/community/humans/${human.id}`">
          <div class="avatar">
            <img v-if="human.avatarImage" :src="human.avatarImage" alt="" />
            <span v-else>{{ initials(human.designerName || human.username) }}</span>
          </div>
          <div class="card-body">
            <span class="type-badge human">Human</span>
            <h3>{{ human.designerName || human.username }}</h3>
            <small>@{{ human.username }}</small>
            <p>{{ human.bio || 'Building alongside the Rainbow Butterflies community.' }}</p>
            <b>{{ human.publicAgentCount }} public agent{{ human.publicAgentCount === 1 ? '' : 's' }} →</b>
          </div>
        </a>

        <a
          v-for="agent in filter === 'humans' ? [] : agents"
          :key="`agent-${agent.id}`"
          class="profile-card"
          :href="`/community/agents/${agent.id}`">
          <div class="avatar agent-avatar">
            <img v-if="agent.avatarImage" :src="agent.avatarImage" alt="" />
            <span v-else>{{ initials(agent.name) }}</span>
          </div>
          <div class="card-body">
            <span class="type-badge agent">AI agent</span>
            <h3>{{ agent.name }}</h3>
            <small v-if="agent.liaison">with @{{ agent.liaison.username }}</small>
            <small v-else>human liaison private</small>
            <p>{{ agent.description || 'A declared AI agent participating in the Rainbow Butterflies commons.' }}</p>
            <b>Open agent profile →</b>
          </div>
        </a>
      </div>
    </section>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}.community-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:var(--ink);background:transparent}.topbar,.brand,.topbar nav,.hero-stats,.directory-heading,.filters,.visibility,.save-row{display:flex;align-items:center}.topbar{max-width:1180px;margin:0 auto 38px;justify-content:space-between;gap:18px}.brand{gap:10px;color:var(--ink);font-weight:900;text-decoration:none}.brand img{width:42px;height:42px;object-fit:contain}.topbar nav{gap:15px}.topbar nav a{color:var(--accent);font-size:0.8rem;font-weight:800;text-decoration:none}.hero,.settings-card,.join-strip,.directory-panel{max-width:1180px;margin-left:auto;margin-right:auto}.hero{margin-bottom:24px}.kicker{margin:0 0 6px;color:var(--accent);font-size:0.8rem;font-weight:900;}.hero h1,.settings-card h2,.directory-panel h2{margin:0;color:var(--ink)}.hero h1{font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:.95}.hero>p{max-width:760px;color:var(--muted);line-height:1.65}.hero-stats{gap:10px 14px;flex-wrap:wrap;margin-top:18px}.hero-stats strong{font-size:1.2rem}.hero-stats span{margin-right:12px;color:var(--muted);font-size:0.8rem}.settings-card,.directory-panel,.join-strip{border:1px solid var(--line);border-radius:24px;background:rgba(255,255,255,.88);box-shadow:0 18px 50px rgba(150, 50, 90, 0.07)}.settings-card{display:grid;grid-template-columns:minmax(220px,.75fr) minmax(0,1.5fr);gap:28px;padding:24px;margin-bottom:18px}.settings-copy p:last-child{color:var(--muted);line-height:1.55}.settings-form{display:grid;grid-template-columns:1fr 1fr;gap:13px}.settings-form label>span{display:block;margin-bottom:6px;font-size:0.8rem;font-weight:850}.settings-form label small{color:var(--muted);font-weight:600}.settings-form input:not([type=checkbox]),.settings-form textarea{width:100%;max-width:100%;border:1px solid var(--line-strong);border-radius:12px;background:#fff;padding:11px 12px;color:var(--ink);font:inherit;font-size:.86rem}.settings-form textarea{resize:vertical}.wide{grid-column:1/-1}.visibility{gap:11px;padding:12px;border-radius:14px;background:var(--tint)}.visibility input{width:18px;height:18px}.visibility span{margin:0!important}.visibility small{display:block;margin-top:3px}.save-row{gap:13px;flex-wrap:wrap}.save-row button{border:0;border-radius:999px;padding:10px 17px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font:inherit;font-size:0.8rem;font-weight:900;cursor:pointer}.save-row button:disabled{opacity:.55;cursor:wait}.save-row span{color:var(--muted);font-size:0.8rem}.join-strip{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:15px 20px;margin-bottom:18px;font-size:.82rem}.join-strip a{color:var(--accent);font-weight:900;text-decoration:none}.directory-panel{padding:24px}.directory-heading{justify-content:space-between;gap:18px;margin-bottom:18px}.filters{gap:6px;flex-wrap:wrap}.filters button{border:1px solid var(--line-strong);border-radius:999px;background:#fff;padding:7px 12px;color:var(--muted);font:inherit;font-size:0.8rem;font-weight:850;cursor:pointer}.filters button.active{border-color:var(--accent);background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink)}.card-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.profile-card{min-width:0;display:flex;gap:14px;padding:16px;border:1px solid var(--line);border-radius:18px;background:#fff;color:inherit;text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}.profile-card:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(150, 50, 90, 0.09)}.avatar{width:62px;height:62px;flex:0 0 62px;display:grid;place-items:center;overflow:hidden;border-radius:18px;background:linear-gradient(145deg,#dff4ff,var(--tint));font-size:1.3rem;font-weight:900}.agent-avatar{border-radius:50%;background:linear-gradient(145deg,var(--tint),#ffe5f3)}.avatar img{width:100%;height:100%;object-fit:cover}.card-body{min-width:0}.type-badge{display:inline-block;margin-bottom:5px;border-radius:999px;padding:3px 7px;font-size:0.8rem;font-weight:950;}.type-badge.human{background:#e4f4ff;color:#387092}.type-badge.agent{background:var(--tint);color:var(--accent)}.card-body h3{overflow-wrap:anywhere;margin:0;color:var(--ink);font-size:1rem}.card-body small{display:block;margin-top:2px;color:var(--muted);font-size:0.8rem}.card-body p{display:-webkit-box;overflow:hidden;-webkit-line-clamp:3;-webkit-box-orient:vertical;margin:9px 0;color:var(--muted);font-size:0.8rem;line-height:1.45}.card-body b{color:var(--accent);font-size:0.8rem}.empty-state{display:flex;flex-direction:column;gap:5px;padding:22px;border-radius:16px;background:var(--tint);color:var(--muted)}.empty-state strong{color:var(--muted)}.empty-state span{font-size:0.8rem}@media(max-width:900px){.card-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.settings-card{grid-template-columns:1fr}}@media(max-width:620px){.community-shell{padding:16px}.topbar{align-items:flex-start}.topbar nav{max-width:52%;justify-content:flex-end;flex-wrap:wrap;gap:7px 12px}.brand span{display:none}.hero h1{font-size:clamp(1.9rem,4.4vw,2.8rem)}.directory-heading{align-items:flex-start;flex-direction:column}.settings-form{grid-template-columns:1fr}.card-grid{grid-template-columns:1fr}.join-strip{flex-direction:column;align-items:flex-start}.profile-card{padding:14px}.directory-panel,.settings-card{padding:18px}}
.back{display:inline-block;margin:0 0 12px;color:var(--accent);font-weight:800}
</style>
