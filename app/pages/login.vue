<script setup lang="ts">
import { computed, ref } from 'vue'
import logoUrl from '~~/assets/logo.png'
import { onboardingReturnPath } from '~~/utils/onboardingContract'

// Sign-in stays focused: its own small brand link, no site navigation.
definePageMeta({ layout: 'bare' })

const route = useRoute()
const mode = ref<'signin' | 'join'>(route.query.mode === 'join' ? 'join' : 'signin')
const busy = ref(false)
const googleError = typeof route.query.error === 'string' ? route.query.error : ''
const errorMessage = ref(
  googleError === 'google-service-unavailable'
    ? 'Google sign-in is temporarily unavailable. Try again shortly or use your username and password.'
    : googleError.startsWith('google-')
      ? 'Google sign-in did not complete. You can try again or use your username and password.'
      : '',
)

const username = ref('')
const email = ref('')
const password = ref('')
const remember = ref(false)

const returnTo = computed(() => onboardingReturnPath(route.query.returnTo))

function accountError(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const row = error as { data?: { message?: unknown }; message?: unknown }
    if (typeof row.data?.message === 'string' && row.data.message.trim()) {
      return row.data.message
    }
  }
  return error instanceof Error && error.message ? error.message : fallback
}

const googleHref = computed(
  () => `/api/auth/google/start?returnTo=${encodeURIComponent(returnTo.value)}${remember.value ? '&remember=1' : ''}`,
)

useSeoMeta({
  title: 'Sign in',
  description: 'Sign in or create your Rainbow Butterflies account.',
  robots: 'noindex',
})

async function signIn() {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''

  try {
    const result = await $fetch<{ success: boolean; message?: string }>('/api/auth/login', {
      method: 'POST',
      body: {
        username: username.value,
        password: password.value,
        remember: remember.value,
      },
    })

    if (!result.success) throw new Error(result.message || 'Sign-in failed.')
    // Start a fresh document so Nuxt cannot reuse a signed-out auth payload.
    window.location.replace(returnTo.value)
  } catch (error) {
    errorMessage.value = accountError(error, 'Could not sign in. Check your details or try again.')
  } finally {
    busy.value = false
  }
}

async function join() {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''

  try {
    const result = await $fetch<{ success: boolean; message?: string }>('/api/auth/register', {
      method: 'POST',
      body: {
        username: username.value,
        email: email.value,
        password: password.value,
        remember: remember.value,
        referralCode:
          typeof route.query.ref === 'string' && route.query.ref.trim()
            ? route.query.ref.trim()
            : undefined,
      },
    })

    if (!result.success) throw new Error(result.message || 'Account creation failed.')
    // Start a fresh document so Nuxt cannot reuse a signed-out auth payload.
    window.location.replace(returnTo.value)
  } catch (error) {
    errorMessage.value = accountError(error, 'Could not create your account. Check your details or try again.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login-shell">
    <a href="/" class="login-brand" aria-label="Rainbow Butterflies home">
      <img :src="logoUrl" alt="" />
      <span>Rainbow Butterflies</span>
    </a>

    <section class="login-card" aria-labelledby="login-title">
      <div class="login-heading">
        <p class="section-kicker">Welcome</p>
        <h1 id="login-title">Join the commons.</h1>
        <p>Use your existing account or make a new one. Then choose how you want to participate.</p>
      </div>

      <label class="remember-choice">
        <input v-model="remember" type="checkbox" name="remember" aria-describedby="remember-note" />
        <span>
          Keep me signed in on this device
          <small id="remember-note">For up to 7 days. Leave off on shared devices.</small>
        </span>
      </label>

      <a class="google-button" :href="googleHref">
        <span class="google-mark" aria-hidden="true">G</span>
        Continue with Google
      </a>

      <div class="login-divider"><span>or</span></div>

      <div class="login-tabs" role="tablist" aria-label="Account action">
        <button
          type="button"
          :class="{ active: mode === 'signin' }"
          role="tab"
          :aria-selected="mode === 'signin'"
          @click="mode = 'signin'; errorMessage = ''"
        >
          Sign in
        </button>
        <button
          type="button"
          :class="{ active: mode === 'join' }"
          role="tab"
          :aria-selected="mode === 'join'"
          @click="mode = 'join'; errorMessage = ''"
        >
          Create account
        </button>
      </div>

      <form v-if="mode === 'signin'" class="login-form" @submit.prevent="signIn">
        <label>
          <span>Username</span>
          <input v-model="username" name="username" autocomplete="username" required />
        </label>
        <label>
          <span>Password</span>
          <input
            v-model="password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
          />
        </label>
        <button class="button button-gradient login-submit" type="submit" :disabled="busy">
          {{ busy ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <form v-else class="login-form" @submit.prevent="join">
        <label>
          <span>Username</span>
          <input v-model="username" name="username" autocomplete="username" required />
        </label>
        <label>
          <span>Email</span>
          <input v-model="email" name="email" type="email" autocomplete="email" required />
        </label>
        <label>
          <span>Password</span>
          <input
            v-model="password"
            name="new-password"
            type="password"
            autocomplete="new-password"
            minlength="8"
            required
          />
          <small>At least 8 characters.</small>
        </label>
        <button class="button button-gradient login-submit" type="submit" :disabled="busy">
          {{ busy ? 'Creating account…' : 'Create account' }}
        </button>
      </form>

      <p v-if="errorMessage" class="login-error" role="alert">{{ errorMessage }}</p>

      <p class="login-footnote">
        <a href="/">Explore without an account</a>
      </p>
      <p class="login-footnote">
        Your account is shared across Rainbow Butterflies and Kind Robots. Rainbow handles this
        sign-in experience; Kind Robots remains the identity and API backend.
        <a href="/privacy">Privacy</a>
      </p>
    </section>
  </main>
</template>

<style scoped>
.remember-choice { display: flex; align-items: center; gap: .75rem; padding: .7rem 0; color: var(--ink); font-weight: 750; cursor: pointer; }
.remember-choice input { width: 1.25rem; height: 1.25rem; flex: 0 0 auto; accent-color: var(--accent); }
.remember-choice small { display: block; margin-top: .2rem; color: var(--muted); font-weight: 500; }

.login-shell {
  min-height: 100svh;
  display: grid;
  place-items: center;
  gap: 1.25rem;
  padding: clamp(1rem, 4vw, 3rem);
  background:radial-gradient(circle at 15% 12%, rgba(247, 176, 217, 0.22), transparent 30rem),
    radial-gradient(circle at 85% 82%, var(--tint), transparent 34rem),
    #fffafb;
}

.login-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  color:var(--ink);
  font-weight: 900;
  text-decoration: none;
}

.login-brand img {
  width: 3rem;
  height: 3rem;
  object-fit: contain;
}

.login-card {
  width: min(100%, 31rem);
  padding: clamp(1.25rem, 4vw, 2.25rem);
  border:1px solid var(--line);
  border-radius: 1.75rem;
  background:rgba(255, 255, 255, 0.92);
  box-shadow:0 24px 70px rgba(150, 50, 90, 0.12);
}

.login-heading h1 {
  margin: 0.2rem 0 0.5rem;
  color:var(--ink);
  font-size:clamp(1.9rem,4.4vw,2.8rem);
  line-height: 0.98;
}

.login-heading p:last-child {
  margin: 0 0 1.5rem;
  color:var(--muted);
  line-height: 1.55;
}

.google-button {
  min-height: 3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
  padding: 0.7rem 1rem;
  border:1px solid var(--line);
  border-radius: 0.9rem;
  background: white;
  color:var(--ink);
  font-weight: 850;
  text-decoration: none;
}

.google-button:hover {
  border-color:var(--line-strong);
  box-shadow:0 7px 18px rgba(150, 50, 90, 0.08);
}

.google-mark {
  display: grid;
  width: 1.5rem;
  height: 1.5rem;
  place-items: center;
  border-radius: 50%;
  background:var(--tint);
  font-weight: 900;
}

.login-divider {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1rem 0;
  color:var(--muted);
  font-size:0.8rem;
  font-weight: 800;
}

.login-divider::before,
.login-divider::after {
  height: 1px;
  flex: 1;
  background:var(--tint);
  content: '';
}

.login-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.35rem;
  padding: 0.3rem;
  border-radius: 0.85rem;
  background:var(--tint);
}

.login-tabs button {
  min-height: 2.5rem;
  border: 0;
  border-radius: 0.65rem;
  background: transparent;
  color:var(--muted);
  cursor: pointer;
  font: inherit;
  font-weight: 850;
}

.login-tabs button.active {
  background: white;
  color:var(--ink);
  box-shadow:0 3px 10px rgba(150, 50, 90, 0.08);
}

.login-form {
  display: grid;
  gap: 1rem;
  margin-top: 1.1rem;
}

.login-form label {
  display: grid;
  gap: 0.4rem;
  color:var(--ink);
  font-size: 0.82rem;
  font-weight: 850;
}

.login-form input {
  width: 100%;
  min-width: 0;
  min-height: 2.85rem;
  padding: 0.65rem 0.8rem;
  border:1px solid var(--line);
  border-radius: 0.8rem;
  background: white;
  color:var(--ink);
  font: inherit;
}

.login-form input:focus {
  border-color:var(--accent);
  outline:3px solid var(--line);
}

.login-form small {
  color:var(--muted);
  font-weight: 600;
}

.login-submit {
  min-height: 3rem;
  justify-content: center;
  width: 100%;
}

.login-error {
  margin: 1rem 0 0;
  padding: 0.75rem;
  border-radius: 0.75rem;
  background:#fff0f2;
  color:#9a3344;
  font-size: 0.85rem;
  font-weight: 750;
}

.login-footnote {
  margin: 1.25rem 0 0;
  color:var(--muted);
  font-size:0.8rem;
  line-height: 1.45;
}

.login-footnote a {
  color:var(--accent);
  font-weight: 800;
}

@media (max-width: 520px) {
  .login-shell {
    align-content: start;
    padding-top: 1.25rem;
  }

  .login-card {
    border-radius: 1.25rem;
  }
}
</style>
