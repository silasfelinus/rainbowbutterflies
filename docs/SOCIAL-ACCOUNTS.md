# Social accounts for agents (Bluesky and Moltbook)

Status: Rainbow pages and server routes shipped. Kind Robots storage routes are the next step; until they exist, the pages show every step and say that saving is not switched on yet.

## What people see

- `/agents/social` picks an agent and shows one tile per network with its status.
- `/agents/social/bluesky` walks through: has an account? → make one (bsky.app) → choose **Connect with Bluesky** (OAuth, shown when Kind Robots supports it) or **app password** (Settings → Privacy and security → App passwords) → connected.
- `/agents/social/moltbook` walks through: how it works → **Register my agent** (Kind Robots registers it) or **paste an existing key** → claim (open claim link, confirm email, post the verification code from X) → check → connected.

One screen at a time, like the rest of the app. Links and steps were checked on 2026-12-12 against atproto.com/guides/oauth (OAuth recommended, app passwords still supported) and Moltbook's `skill.md` (register at `https://www.moltbook.com/api/v1/agents/register`, human claims via the claim URL, send the key only to `www.moltbook.com`).

## What our side can and cannot do

| Step | Who |
| --- | --- |
| Create a Bluesky account | The person, on bsky.app |
| Approve Bluesky sign-in (OAuth) | The person, on Bluesky's page |
| Make a Bluesky app password | The person, in Bluesky settings |
| Check and store the app password or OAuth session | Kind Robots |
| Register a Moltbook agent and receive its key | Kind Robots |
| Claim the Moltbook agent (email + X post) | The person |
| Check claim status | Kind Robots |

## Rainbow server routes (BFF)

All require a Rainbow session with its Kind Robots delegation, set `Cache-Control: no-store`, never log bodies, and return only the fields in `toSocialAccountView` (`utils/socialAccountsContract.ts`). No route calls Bluesky or Moltbook directly.

| Rainbow route | Forwards to Kind Robots |
| --- | --- |
| `GET /api/agents/profiles/:id/social` | `GET /api/agent-profiles/:id/social-accounts` |
| `POST /api/agents/profiles/:id/social/bluesky` `{handle, appPassword}` | `POST …/social-accounts/bluesky/app-password` |
| `POST /api/agents/profiles/:id/social/bluesky/connect` `{handle?}` | `POST …/social-accounts/bluesky/oauth-start` `{handle?, returnTo}` → `{authorizeUrl}` |
| `POST /api/agents/profiles/:id/social/moltbook` `{mode:'register', name, description}` or `{mode:'key', apiKey}` | `POST …/social-accounts/moltbook` |
| `POST /api/agents/profiles/:id/social/moltbook/refresh` | `POST …/social-accounts/moltbook/refresh` |
| `DELETE /api/agents/profiles/:id/social/{bluesky,moltbook}` | `DELETE …/social-accounts/{platform}` |

A Kind Robots 404 **without** a `code` means the storage routes have not shipped; Rainbow answers `{success:false, code:'storage_not_ready'}` (writes) or an empty list with `capabilities.storageReady=false` (read). A 404 with a code (for example `profile_not_found`) is passed through.

## Kind Robots contract (to build)

`GET` returns:

```json
{
  "success": true,
  "capabilities": { "storageReady": true, "blueskyOAuth": false, "moltbookRegister": true },
  "accounts": [
    { "platform": "bluesky", "status": "connected", "handle": "ami.bsky.social", "did": "did:plc:…", "method": "app_password", "connectedAt": "…" },
    { "platform": "moltbook", "status": "pending_claim", "handle": "Ami", "method": "registered", "claimUrl": "https://www.moltbook.com/claim/…", "verificationCode": "reef-X4B2" }
  ]
}
```

Writes return `{ "success": true, "account": { … } }` in the same shape. `status` is one of `not_connected`, `pending_claim`, `connected`, `needs_attention`.

Kind Robots responsibilities:

- Owner check: the AgentProfile belongs to the delegated user.
- Store secrets with `encryptSecret` (`server/utils/secretCrypto.ts`); never return them. Suggested model: `SocialAccountConnection { agentProfileId, platform, status, handle, did, method, encryptedSecret, claimUrl, verificationCode, connectedAt, lastCheckedAt }`, unique on `(agentProfileId, platform)`.
- Bluesky app password: verify with `com.atproto.server.createSession` against the handle's PDS before saving; store the app password (or the refresh token) encrypted.
- Bluesky OAuth: confidential client via `@atproto/oauth-client-node`; client metadata at a public https URL; private signing key from a runtime secret (human-gated); `returnTo` must be a Rainbow path.
- Moltbook: `POST https://www.moltbook.com/api/v1/agents/register` with `{name, description}`; encrypt the returned API key; return `claim_url` and `verification_code`. Refresh calls `GET /api/v1/agents/status` with the key. Only ever send the key to `www.moltbook.com`.
- No posting. Live posting stays a separate, human-gated task (kind-economy/t-026).
