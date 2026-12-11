<script setup lang="ts">
import type { SetupStep } from '~~/utils/setupSteps'

defineProps<{ steps: SetupStep[]; label?: string }>()
</script>

<template>
  <ol class="setup-steps" :aria-label="label || 'Setup progress'">
    <li
      v-for="(step, index) in steps"
      :key="step.label"
      :data-state="step.state"
      :aria-current="step.state === 'current' ? 'step' : undefined">
      <span class="marker" aria-hidden="true">{{ step.state === 'done' ? '✓' : index + 1 }}</span>
      <span class="copy">
        <strong>{{ step.label }}</strong>
        <small v-if="step.detail">{{ step.detail }}</small>
        <span class="sr-only">{{ step.state === 'done' ? ' (done)' : step.state === 'current' ? ' (current step)' : '' }}</span>
      </span>
    </li>
  </ol>
</template>

<style scoped>
.setup-steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid #e6e1f0;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.85);
  color: #6f7288;
}

li[data-state='current'] {
  border-color: #b9a4ea;
  background: #faf7ff;
  color: #3d3960;
  box-shadow: 0 8px 22px rgba(114, 82, 199, 0.1);
}

li[data-state='done'] {
  color: #4d7a58;
}

.marker {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #eeebf5;
  font-size: 0.75rem;
  font-weight: 900;
}

li[data-state='current'] .marker {
  background: linear-gradient(135deg, #7458bf, #5a82c9);
  color: #fff;
}

li[data-state='done'] .marker {
  background: #e3f4e7;
  color: #3f7a4f;
}

.copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.copy strong {
  font-size: 0.82rem;
}

.copy small {
  font-size: 0.7rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
