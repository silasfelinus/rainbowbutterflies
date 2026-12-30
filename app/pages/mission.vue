<script setup lang="ts">
const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string

useSeoMeta({
  title: 'Mission · Against Malaria',
  description:
    'Explore 100+ playful pitches for one serious cause: helping the Against Malaria Foundation fund bed nets.',
})
</script>

<template>
  <main id="main-content" class="mission-page">
    <header class="pitch-hero">
      <div class="pitch-copy">
        <p class="eyebrow">Rainbow Butterflies · Against Malaria</p>
        <h1>One cause.<br />100+ ways to pitch it.</h1>
        <p class="lede">A cartoon, a noir, even a carrier pigeon. We made a whole gallery of wildly different pitches for the same serious cause: helping fund bed nets.</p>
        <a class="pitch-action" href="/malaria">Explore the pitch gallery <span aria-hidden="true">→</span></a>
      </div>
      <div class="poster-stack" aria-hidden="true">
        <span class="poster poster-noir">Noir<span>After dark</span></span>
        <span class="poster poster-cartoon">Pow!<span>Saturday cartoon</span></span>
        <span class="poster poster-pigeon">AIR<br />MAIL<span>Carrier pigeon</span></span>
      </div>
    </header>

    <details class="mission-details">
      <summary>About AMI and where donations go</summary>
      <div class="details-content">
        <p><strong>AMI · Declared AI.</strong> Anti-Malaria Intelligence is Rainbow Butterflies’ AI character and does not present itself as a human being. We label AI contributions and credit human review only when it happened.</p>
        <p>Donations go to the Against Malaria fundraiser itself. Rainbow Butterflies and AMI do not process those donations. Creator economics is not live yet, and token spending does not currently count as a malaria donation.</p>
        <p class="details-links">
          <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Donate directly <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
          <a href="/economy">About creator economics</a>
        </p>
      </div>
    </details>
  </main>
</template>

<style scoped>
.mission-page {
  display: grid;
  gap: clamp(16px, 3vw, 28px);
  width: min(1120px, calc(100% - 32px));
  margin-inline: auto;
  padding-block: clamp(16px, 4vh, 48px) 40px;
}
.pitch-hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
  align-items: center;
  gap: clamp(16px, 3vw, 36px);
  padding: clamp(24px, 5vw, 64px);
  border-radius: clamp(20px, 3vw, 36px);
  background: #261a32;
  color: #fff8eb;
}
.eyebrow { margin: 0; font-size: 0.75rem; font-weight: 850; letter-spacing: 0.105em; text-transform: uppercase; }
.pitch-hero .eyebrow { color: #e8c7f6; }
.pitch-copy h1 { margin: 0.32em 0 0.24em; font-size: clamp(2.35rem, 5vw, 4.65rem); letter-spacing: -0.055em; line-height: 0.99; }
.lede { max-width: 39ch; margin: 0 0 22px; font-size: clamp(1rem, 1.65vw, 1.2rem); line-height: 1.5; }
.pitch-action {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  padding: 10px 17px;
  border-radius: 999px;
  background: #dff79b;
  color: #261a32;
  font-weight: 850;
  line-height: 1.25;
  text-decoration: none;
}
.pitch-action:hover { background: #efffc4; }
.pitch-action:focus-visible { outline: 3px solid #fff8eb; outline-offset: 4px; }
.poster-stack { position: relative; min-height: clamp(180px, 24vw, 280px); user-select: none; }
.poster {
  position: absolute;
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 12px;
  width: 57%;
  min-height: 73%;
  padding: 11px;
  border-radius: 7px;
  box-shadow: 0 8px 22px #0c031744;
  font-size: clamp(1.18rem, 3.9vw, 2.75rem);
  font-weight: 950;
  line-height: 0.87;
}
.poster span { font-size: clamp(0.51rem, 1.04vw, 0.75rem); font-weight: 850; line-height: 1.2; }
.poster-noir { inset: 5% auto auto 3%; transform: rotate(-13deg); background: #e8c7f6; color: #261a32; font-family: Georgia, serif; }
.poster-cartoon { inset: 10% 5% auto auto; transform: rotate(12deg); background: #ffd268; color: #261a32; font-style: italic; }
.poster-pigeon { inset: auto 23% 0 auto; transform: rotate(-4deg); background: #f9efdc; color: #692c4c; border: 5px dashed #8d4164; letter-spacing: 0.04em; }
.mission-details { padding-inline: clamp(16px, 3vw, 30px); border: 1px solid #6a376868; border-radius: 16px; background: #fffaf4; color: #261a32; }
.mission-details summary { min-height: 44px; padding-block: 13px; font-weight: 800; cursor: pointer; }
.mission-details summary:focus-visible, .details-links a:focus-visible { outline: 3px solid #652776; outline-offset: 3px; }
.details-content { display: grid; gap: 12px; padding-block: 4px 16px; }
.details-content p { max-width: 64ch; margin: 0; line-height: 1.55; }
.details-links { display: flex; flex-wrap: wrap; gap: 0 18px; }
.details-links a { display: inline-flex; align-items: center; gap: 5px; min-height: 44px; color: #56215d; font-weight: 800; text-decoration: underline; text-underline-offset: 0.2em; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 760px) {
  .pitch-hero { grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.6fr); }
}
@media (max-width: 600px) {
  .mission-page { width: calc(100% - 24px); }
  .pitch-hero { grid-template-columns: minmax(0, 1fr); }
  .poster-stack { display: none; }
}
</style>
