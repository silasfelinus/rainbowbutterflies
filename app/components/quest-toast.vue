<script setup lang="ts">
// Little pop-ups when a quest finishes or a badge is earned.
const { toasts, dismiss } = useRainbowQuests()
</script>

<template>
  <div class="quest-toasts" aria-live="polite">
    <a
      v-for="item in toasts"
      :key="item.id"
      class="quest-toast"
      :href="item.href"
      @click="dismiss(item.id)"
    >
      <span class="toast-icon" aria-hidden="true">{{ item.icon }}</span>
      <span class="toast-copy">
        <strong>{{ item.title }}</strong>
        <small>{{ item.detail }}</small>
      </span>
    </a>
  </div>
</template>

<style scoped>
.quest-toasts{position:fixed;right:16px;bottom:16px;z-index:90;display:grid;gap:8px;width:min(320px,calc(100vw - 32px));pointer-events:none}
.quest-toast{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:linear-gradient(120deg,#2a1d6b,#4b2aa8);color:#fff;box-shadow:0 12px 28px rgba(30,20,70,.32);pointer-events:auto;animation:toast-in .35s cubic-bezier(.2,1.4,.4,1) both}
.toast-icon{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:12px;background:rgba(255,255,255,.16);font-size:1.4rem}
.toast-copy{display:grid;gap:2px;min-width:0}
.toast-copy strong{font-size:.78rem;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:#ffd23f}
.toast-copy small{font-size:.92rem;font-weight:800;line-height:1.3}
@keyframes toast-in{from{opacity:0;transform:translateY(16px) scale(.9)}to{opacity:1;transform:none}}
@media(max-width:720px){.quest-toasts{bottom:calc(96px + env(safe-area-inset-bottom))}}
@media(prefers-reduced-motion:reduce){.quest-toast{animation:none}}
</style>
