<script setup lang="ts">
type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: auth } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-auth-me',
  default: signedOutState,
})
const authState = computed(() => auth.value ?? signedOutState())

useSeoMeta({
  title: 'Notification settings',
  description: 'Choose which Rainbow Butterflies events may reach you outside the website.',
})
</script>

<template>
  <main id="main-content" class="notification-shell">
    <section class="hero">
      <div>
        <p class="kicker">Notification settings</p>
        <h1>Choose what is worth interrupting you for.</h1>
        <p>Everything starts off. Turn on only the few things you want to hear about outside the website. These also live on your <a href="/settings#notifications">settings page</a>.</p>
      </div>
    </section>

    <section v-if="!authState.authenticated" class="panel signed-out">
      <h2>Sign in to manage notifications</h2>
      <p>Your Rainbow Butterflies account is shared with Kind Robots, so these choices follow you on both sites.</p>
      <a class="primary" href="/login?returnTo=%2Fnotifications">Sign in or create an account</a>
    </section>

    <template v-else>
      <section class="panel">
        <header class="panel-heading">
          <div>
            <p class="kicker">What can reach you</p>
            <h2>Small on purpose.</h2>
          </div>
        </header>
        <SettingsNotifications />
      </section>

      <section class="boundary-card">
        <span aria-hidden="true">✦</span>
        <div>
          <strong>Website state is the authority.</strong>
          <p>Any future email will follow only the choices saved here. No outside mailing list decides who hears from us.</p>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}.notification-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:var(--ink);background:transparent}.topbar,.brand,.topbar nav,.hero,.panel-heading,.preference-row,.save-row,.boundary-card{display:flex;align-items:center}.topbar,.hero,.panel,.status,.boundary-card{max-width:1040px;margin-left:auto;margin-right:auto}.topbar{justify-content:space-between;gap:16px;margin-bottom:40px}.brand{gap:10px;color:var(--ink);font-weight:900;text-decoration:none}.brand img{width:42px;height:42px;object-fit:contain}.topbar nav{gap:15px}.topbar nav a{color:var(--accent);font-size:0.8rem;font-weight:800;text-decoration:none}.hero{align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.hero>div{max-width:720px}.kicker{margin:0 0 6px;color:var(--accent);font-size:0.8rem;font-weight:900;}.hero h1,.panel h2{margin:0;color:var(--ink)}.hero h1{font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:.95;letter-spacing:-.05em}.hero>div>p:last-child{margin:13px 0 0;color:var(--muted);line-height:1.6}.summary-card{min-width:190px;padding:18px;border:1px solid var(--line);border-radius:20px;background:rgba(255,255,255,.9);box-shadow:0 12px 35px rgba(150, 50, 90, 0.06)}.summary-card strong,.summary-card span,.summary-card small{display:block}.summary-card strong{font-size:2rem;color:var(--accent)}.summary-card span{font-size:0.8rem;font-weight:900;color:var(--muted)}.summary-card small{margin-top:6px;color:var(--muted);font-size:0.8rem;line-height:1.45}.panel{padding:clamp(20px,3vw,30px);border:1px solid var(--line);border-radius:24px;background:rgba(255,255,255,.92);box-shadow:0 18px 50px rgba(150, 50, 90, 0.08)}.panel-heading{justify-content:space-between;gap:15px;margin-bottom:10px}.loading{font-size:0.8rem;color:var(--muted)}.preference-row{justify-content:space-between;gap:24px;padding:20px 4px;border-top:1px solid var(--line);cursor:pointer}.preference-copy{display:grid;gap:5px}.preference-copy strong{color:var(--ink)}.preference-copy small{max-width:720px;color:var(--muted);font-size:0.8rem;line-height:1.55}.preference-row input{width:24px;height:24px;flex:0 0 auto;accent-color:var(--accent)}.save-row{align-items:flex-end;justify-content:space-between;gap:28px;padding-top:19px;border-top:1px solid var(--line)}.save-row p{max-width:720px;margin:0;color:var(--muted);font-size:0.8rem;line-height:1.55}.primary{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;padding:10px 15px;border:0;border-radius:999px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font-weight:900;text-decoration:none;cursor:pointer}.primary:disabled{opacity:.55;cursor:default}.signed-out{display:grid;justify-items:start;gap:12px}.signed-out p{margin:0;color:var(--muted)}.status{margin-bottom:14px;padding:11px 14px;border-radius:12px;font-size:0.8rem}.status.error{border:1px solid #efd2d2;background:#fff5f4;color:#8b4e55}.status.success{border:1px solid #cfe7d3;background:#f4fbf5;color:#4f7859}.boundary-card{gap:13px;margin-top:14px;padding:17px 20px;border:1px solid var(--line-strong);border-radius:18px;background:var(--tint)}.boundary-card>span{display:grid;place-items:center;width:34px;height:34px;flex:0 0 auto;border-radius:11px;background:var(--tint);color:var(--accent)}.boundary-card strong{color:var(--muted)}.boundary-card p{margin:4px 0 0;color:var(--muted);font-size:0.8rem;line-height:1.5}@media(max-width:720px){.notification-shell{padding:16px}.topbar{align-items:flex-start}.brand span{display:none}.topbar nav{gap:10px;flex-wrap:wrap;justify-content:flex-end}.hero{align-items:flex-start;flex-direction:column}.summary-card{width:100%}.preference-row{align-items:flex-start}.save-row{align-items:flex-start;flex-direction:column}.save-row .primary{width:100%}}
</style>
