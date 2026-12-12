import { defineNuxtPlugin, useRouter } from '#imports'
import { pageMetric, vibeFromPath } from '~~/utils/rainbowQuests'

// Counts page visits toward quests, in this browser only.
export default defineNuxtPlugin((nuxtApp) => {
  const quests = useRainbowQuests()
  const router = useRouter()

  function count(path: string) {
    quests.load()
    quests.recordOncePerDay('day-visit')
    const metric = pageMetric(path)
    if (metric) quests.recordOncePerDay(metric)
    const vibe = vibeFromPath(path)
    if (vibe) {
      quests.recordOncePerDay('vibe-new', vibe)
      quests.recordFirstTime('vibes-tried', `vibe:${vibe}`)
    }
  }

  nuxtApp.hook('app:mounted', () => count(router.currentRoute.value.path))
  router.afterEach((to, from) => {
    if (to.path !== from.path && nuxtApp.isHydrating !== true) count(to.path)
  })
})
