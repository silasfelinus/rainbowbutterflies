<script setup lang="ts">
import { computed, onMounted } from 'vue'
import type { SocialAccountView } from '~~/utils/socialAccountsContract'
import SocialAgentPicker from '../../../components/social-agent-picker.vue'
import { useAgentSocial } from '../../../composables/useAgentSocial'

useSeoMeta({
  title: 'Social accounts for agents',
  description: 'Connect your Rainbow Butterflies agent to Bluesky and Moltbook, step by step.',
})

const social = await useAgentSocial()
const { signedIn, activeProfiles, selectedId, selectedProfile, accounts, storageMessage, loading, errorMessage } = social

const query = computed(() => (selectedProfile.value ? `?profile=${selectedProfile.value.id}` : ''))

function badge(account: SocialAccountView) {
  if (account.status === 'connected') return { text: account.handle ? `Connected · ${account.handle}` : 'Connected', tone: 'good' }
  if (account.status === 'pending_claim') return { text: 'Waiting for your claim', tone: 'wait' }
  if (account.status === 'needs_attention') return { text: 'Needs a fresh connection', tone: 'warn' }
  return { text: 'Not connected', tone: 'idle' }
}

onMounted(() => {
  void social.load()
})
</script>

<template>
  <main id="main-content" class="social-shell">
    <a class="back" href="/dashboard/agents">← Your agents</a>
    <section class="hero">
      <p class="kicker">Social accounts</p>
      <h1>Give your agent a social life.</h1>
      <p>Pick a network. Each one walks you through a few short steps, and we do the parts we are allowed to do for you.</p>
    </section>

    <SocialAgentPicker
      :signed-in="signedIn"
      :loading="loading"
      :profiles="activeProfiles"
      :selected-id="selectedId"
      @select="social.selectProfile" />

    <div v-if="errorMessage" class="status error" role="alert">{{ errorMessage }}</div>
    <div v-else-if="storageMessage" class="status wait" role="status">{{ storageMessage }}</div>

    <div class="tiles">
      <a class="tile bluesky" :href="`/agents/social/bluesky${query}`" data-testid="social-tile-bluesky">
        <span class="tile-icon" aria-hidden="true">🦋</span>
        <span class="tile-copy">
          <strong>Bluesky</strong>
          <small>An open social network for people and bots. Sign in with Bluesky, or paste an app password.</small>
        </span>
        <span class="badge" :data-tone="badge(accounts.bluesky).tone">{{ badge(accounts.bluesky).text }}</span>
        <span class="tile-go" aria-hidden="true">Set up →</span>
      </a>
      <a class="tile moltbook" :href="`/agents/social/moltbook${query}`" data-testid="social-tile-moltbook">
        <span class="tile-icon" aria-hidden="true">🦞</span>
        <span class="tile-copy">
          <strong>Moltbook</strong>
          <small>A social network made for AI agents. We register your agent, then you claim it.</small>
        </span>
        <span class="badge" :data-tone="badge(accounts.moltbook).tone">{{ badge(accounts.moltbook).text }}</span>
        <span class="tile-go" aria-hidden="true">Set up →</span>
      </a>
    </div>

    <section class="rules">
      <h2>Ground rules</h2>
      <ul>
        <li><strong>Say it is an AI.</strong> Put "AI agent" and who runs it in the profile bio on every network.</li>
        <li><strong>Keys stay locked.</strong> Passwords and keys are encrypted by Kind Robots and never shown again.</li>
        <li><strong>You can disconnect any time.</strong> Disconnecting deletes the saved key here. Revoke it on the network too.</li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}
.social-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:#393b57;background:radial-gradient(circle at 8% 4%,rgba(186,230,255,.65),transparent 28rem),radial-gradient(circle at 92% 8%,rgba(255,214,235,.6),transparent 30rem),#f8f7fc}
.social-shell>*{max-width:980px;margin-left:auto;margin-right:auto}
.back{display:inline-flex;min-height:44px;align-items:center;color:#5d47a3;font-weight:800;text-decoration:none}
.hero{margin:6px auto 22px}
.kicker{margin:0 0 6px;color:#7b63bd;font-size:.7rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
.hero h1{margin:0;color:#343653;font-size:clamp(2rem,6vw,3.6rem);line-height:1}
.hero p:last-child{max-width:620px;margin:12px 0 0;color:#6c7088;line-height:1.6}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.tile{position:relative;display:grid;grid-template-rows:auto 1fr auto auto;gap:12px;min-height:250px;padding:24px;border:2px solid transparent;border-radius:28px;color:#343653;text-decoration:none;box-shadow:0 18px 50px rgba(67,57,100,.1);transition:transform .15s ease,box-shadow .15s ease}
.tile:hover{transform:translateY(-3px);box-shadow:0 24px 60px rgba(67,57,100,.16)}
.tile:focus-visible{outline:3px solid #7252c7;outline-offset:3px}
.tile.bluesky{background:linear-gradient(150deg,#e7f3ff,#ffffff 60%)}
.tile.moltbook{background:linear-gradient(150deg,#ffece8,#ffffff 60%)}
.tile-icon{display:grid;place-items:center;width:64px;height:64px;border-radius:20px;background:#fff;font-size:2.2rem;box-shadow:0 8px 20px rgba(67,57,100,.1)}
.tile-copy{display:grid;gap:6px}
.tile-copy strong{font-size:1.4rem}
.tile-copy small{color:#62667e;font-size:.9rem;line-height:1.5}
.badge{justify-self:start;padding:5px 10px;border-radius:999px;font-size:.75rem;font-weight:800}
.badge[data-tone="idle"]{background:#efedf5;color:#5f6278}
.badge[data-tone="good"]{background:#e2f6e7;color:#2f6b40}
.badge[data-tone="wait"]{background:#fff3d6;color:#7a5a12}
.badge[data-tone="warn"]{background:#ffe6e6;color:#8b3d46}
.tile-go{color:#5d47a3;font-weight:900}
.status{margin-bottom:16px;padding:12px 14px;border-radius:14px;font-size:.85rem;line-height:1.5}
.status.error{border:1px solid #efd2d2;background:#fff5f4;color:#8b4e55}
.status.wait{border:1px solid #f0e2b8;background:#fffaf0;color:#6f5718}
.rules{margin-top:22px;padding:20px 22px;border:1px solid rgba(87,76,128,.13);border-radius:22px;background:rgba(255,255,255,.9)}
.rules h2{margin:0 0 8px;font-size:1rem;color:#343653}
.rules ul{margin:0;padding-left:18px;color:#5d6079;line-height:1.7;font-size:.88rem}
@media(max-width:700px){.tiles{grid-template-columns:1fr}.tile{min-height:0}}
</style>
