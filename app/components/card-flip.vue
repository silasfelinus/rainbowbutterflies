<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

// Turns a card over: it leaves the grid, grows to the middle of the screen and
// shows its back, the way cards do in Kind Robots' galleries (kind_robots:
// components/gallery/kr-card-flip.vue). A press outside, Escape or Back puts
// it down again.
defineProps<{ label: string }>()
const open = defineModel<boolean>({ required: true })

// `there` mounts the panel, `shown` moves it: a frame later on the way in, so
// there is something to turn from, and a whole turn earlier on the way out.
const there = ref(false)
const shown = ref(false)
const panel = ref<HTMLElement | null>(null)
let before: HTMLElement | null = null
let leaving: ReturnType<typeof setTimeout> | undefined
const LEAVE_MS = 260

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

function release() {
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
}

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

watch(open, async (isOpen) => {
  clearTimeout(leaving)
  if (!isOpen) {
    release()
    shown.value = false
    before?.focus({ preventScroll: true })
    leaving = setTimeout(() => { there.value = false }, LEAVE_MS)
    return
  }
  before = document.activeElement instanceof HTMLElement ? document.activeElement : null
  there.value = true
  document.addEventListener('keydown', onKey)
  // The page behind must not shift when its scroll bar goes.
  document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`
  document.body.style.overflow = 'hidden'
  await nextTick()
  await frame()
  await frame()
  shown.value = open.value
  panel.value?.focus()
})

onBeforeUnmount(() => {
  clearTimeout(leaving)
  if (open.value) release()
})
</script>

<template>
  <Teleport to="body">
    <div v-if="there" class="cf" :class="{ shown }" @click.self="open = false">
      <div ref="panel" class="cf-panel" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
        <slot :close="() => { open = false }" />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cf { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); background: rgba(43, 18, 48, 0.62); opacity: 0; perspective: 1600px; transition: opacity 0.24s ease; }
.cf.shown { opacity: 1; }
/* No preserve-3d: on an iPhone it stops the card from scrolling. */
.cf-panel { display: flex; flex-direction: column; width: 100%; max-width: 46rem; max-height: 100%; min-height: 0; overflow: hidden; border-radius: 28px; outline: none; box-shadow: 0 25px 60px rgba(20, 0, 25, 0.5); transform: rotateY(-180deg) scale(0.55); opacity: 0; transition: transform 0.26s cubic-bezier(0.4, 0.1, 0.2, 1), opacity 0.2s ease; }
.shown .cf-panel { transform: none; opacity: 1; transition: transform 0.52s cubic-bezier(0.4, 0.1, 0.2, 1), opacity 0.26s ease; }
@media (prefers-reduced-motion: reduce) { .cf-panel { transform: none; } }
</style>
