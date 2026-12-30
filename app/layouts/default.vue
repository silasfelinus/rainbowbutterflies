<script setup lang="ts">
import { computed } from 'vue'
import { sectionOf } from '~~/utils/siteSections'

const route = useRoute()
const section = computed(() => sectionOf(route.path))
</script>

<template>
  <div class="app-frame" :data-section="section">
    <AppNav />
    <div class="app-main">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.app-frame {
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  min-height: 100vh;
}

.app-main {
  min-width: 0;
}

@media (max-width: 1100px) {
  .app-frame {
    grid-template-columns: 88px minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .app-frame {
    display: block;
  }

  .app-main {
    padding-bottom: calc(138px + env(safe-area-inset-bottom));
  }
}
</style>
