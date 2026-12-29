<script setup lang="ts">
defineProps<{ character: { name: string; kind: string; imageUrl: string | null } }>()
</script>

<template>
  <li class="co-card job">
    <div class="job-face"><BotPortrait :name="character.name" :kind="character.kind" :src="character.imageUrl" /></div>
    <div class="job-copy">
      <strong>{{ character.name }}</strong>
      <slot />
    </div>
    <div class="job-action"><slot name="actions" /></div>
  </li>
</template>

<style scoped>
.job { grid-template-columns: clamp(44px, 8vw, 62px) minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: clamp(10px, 2vw, 16px); }
.job-face { border-radius: 12px; }
.job-face :deep(.bot-portrait) { font-size: 1.4rem; }
.job-copy { min-width: 0; overflow-wrap: anywhere; }
.job-copy strong { display: block; line-height: 1.2; }
.job-copy :slotted(p) { margin: 4px 0 0; }
.job-action { display: grid; gap: 6px; justify-items: end; }
.job-action :slotted(.co-btn) { min-height: 44px; }
@media (max-width: 520px) {
  .job { grid-template-columns: 48px minmax(0, 1fr); align-items: start; }
  .job-action { grid-column: 2; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }
}
</style>