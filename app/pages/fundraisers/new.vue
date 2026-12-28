<script setup lang="ts">
import FundraiserShell from '../../components/fundraiser-shell.vue'
import FundraiserForm from '../../components/fundraiser-form.vue'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

const auth = await useFundraiserAuth()

useSeoMeta({ title: 'Share a fundraiser · Rainbow Butterflies', robots: 'noindex' })
</script>

<template>
  <FundraiserShell
    kicker="Share a fundraiser"
    title="Tell us about a good cause."
    lede="Four quick steps. An administrator reviews it before it goes live, usually within a few days."
    :back="{ href: '/fundraisers', label: 'Community fundraisers' }">
    <FundraiserForm v-if="auth?.authenticated" />
    <section v-else class="frn-signin">
      <span aria-hidden="true">🦋</span>
      <h2>Sign in to start a fundraiser</h2>
      <p>Signing in lets us show you how the review is going, and lets you edit or take it down later.</p>
      <a :href="loginHref('/fundraisers/new')">Sign in</a>
    </section>
  </FundraiserShell>
</template>

<style scoped>
.frn-signin{display:grid;justify-items:center;gap:10px;padding:32px 22px;border-radius:28px;background:rgba(255,255,255,.94);text-align:center;box-shadow:0 16px 44px rgba(150, 50, 90, 0.08)}
.frn-signin span{font-size:2.6rem}
.frn-signin h2{margin:0;color:var(--ink)}
.frn-signin p{max-width:460px;margin:0;color:var(--muted);line-height:1.55}
.frn-signin a{display:inline-flex;align-items:center;min-height:48px;padding:0 26px;border-radius:16px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font-weight:900;text-decoration:none}
.frn-signin a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
</style>
