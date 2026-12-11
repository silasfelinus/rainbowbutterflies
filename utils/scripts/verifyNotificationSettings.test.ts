import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const notificationsPage = readFileSync('app/pages/notifications.vue', 'utf8')
const settingsPage = readFileSync('app/pages/settings.vue', 'utf8')
const component = readFileSync('app/components/settings-notifications.vue', 'utf8')
// The toggles live in one shared component used by /notifications and /settings.
const page = `${notificationsPage}\n${component}`
const identity = readFileSync('app/components/identity-control.vue', 'utf8')
const preferenceGet = readFileSync('server/api/notifications/preferences.get.ts', 'utf8')
const preferencePatch = readFileSync('server/api/notifications/preferences.patch.ts', 'utf8')

// Notification settings are discoverable from the signed-in account control,
// which opens the settings hub that embeds the same component.
assert.match(identity, /href="\/settings"/)
assert.match(notificationsPage, /<SettingsNotifications \/>/)
assert.match(settingsPage, /<SettingsNotifications \/>/)
assert.match(settingsPage, /id="notifications"/)
assert.match(page, /Notification settings/)
assert.match(page, /Everything starts off/)
assert.match(page, /No existing account is subscribed automatically/)

// The UI owns exactly the three deliberately small v2 notification classes.
for (const field of ['agentAttention', 'forumReplyMention', 'scheduledAgentFailure']) {
  assert.match(page, new RegExp(`preference\\.${field}`))
  assert.match(preferencePatch, new RegExp(`body\\.${field}`))
}
assert.match(page, /Agent asks for your attention/)
assert.match(page, /Direct forum replies or mentions/)
assert.match(page, /Scheduled agent failure/)

// Browser traffic stays behind Rainbow's encrypted BFF delegation and may not
// nominate another user or smuggle extra delivery fields through.
for (const route of [preferenceGet, preferencePatch]) {
  assert.match(route, /requireRainbowBff\(event\)/)
  assert.match(route, /kindRobotsAs/)
  assert.match(route, /\/api\/rainbow\/notifications\/preferences/)
  assert.doesNotMatch(route, /userId|email|transport|provider/)
}
assert.match(preferencePatch, /method: 'PATCH'/)
assert.match(preferencePatch, /requiredBoolean/)

// t-048 stores opt-ins only. External delivery and provider secrets remain t-049.
for (const source of [page, settingsPage, preferenceGet, preferencePatch]) {
  assert.doesNotMatch(source, /BREVO_API_KEY|api\.brevo\.com|sendTransactionalEmail/)
}
assert.match(component, /Email delivery is not switched on yet/)
assert.match(component, /sends you no email today/)
assert.match(notificationsPage, /Website state is the authority/)

console.log('Rainbow notification settings contract: OK')
