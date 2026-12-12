# Mission metrics

Rainbow Butterflies measures a small set of mission-funnel signals without installing a third-party analytics product or creating a durable visitor identifier.

## Browser behavior

The client emits only:

- one `visit` or `return_visit` event per browser per UTC day;
- a `fundraiser_click` when a visitor follows the configured Against Malaria fundraiser link.

The browser keeps three values in local storage only:

- `rb_seen=1`, a boolean indicating that this browser has visited before;
- `rb_visit_day=YYYY-MM-DD`, the last UTC day counted;
- `rb_attribution`, containing a bucketed source/campaign pair plus a day-level expiry up to 30 days later.

These values are never cookies and therefore are not sent with ordinary HTTP requests. None is a random or stable visitor id. The app does not collect `document.referrer`, user-agent strings, full browsing URLs, IP addresses, browser fingerprints, or cross-site identifiers.

Source/campaign comes only from explicit `utm_source` / `utm_campaign` (or `source` / `campaign`) query values. Those values are not stored verbatim: they are normalized into small checked-in vocabularies for known channel families and launch experiments. Unrecognized source or campaign text collapses to `other`, preventing arbitrary query-string text from becoming analytics metadata. Placement is likewise limited to `home`, `header`, `hero`, `impact`, `footer`, or `unknown`.

Fundraiser clicks are classified by that coarse page placement. The link destination remains the direct Against Malaria fundraiser.

## BFF boundary

The browser sends events only to Rainbow's same-origin `POST /api/mission/event` route. The BFF rebuilds the request from the strict allowlisted event/source/campaign/placement shape before forwarding it to Kind Robots. Extra browser-supplied fields are discarded rather than proxied.

`GET /api/mission/summary?days=30` proxies the aggregate Kind Robots summary for a bounded 1–90 day window. It contains counts, not visitor records.

## Pitch votes and shares

Each Against Malaria vibe page (`/malaria/<slug>`) ends with a small "Did this vibe land?" strip.

- **Votes:** one up or down vote per vibe per browser. The choice is kept only in this browser's `localStorage` (`rb_pitch_votes`), so tapping again takes it back and switching sends an undo for the old one. Kind Robots receives `pitch_upvote`, `pitch_downvote` or the matching `_undo` event with the vibe slug and nothing else that could identify the voter. One person can still vote from several browsers; treat the counts as a fun signal, not a poll.
- **Shares:** the share sheet sends `pitch_share` with the vibe slug and the button used (`copy`, `device`, `bluesky`, `x`, `facebook`, `reddit`, `whatsapp`, `linkedin`, `email`). It never sends who is sharing or with whom. Shared links carry `utm_campaign=pitch-share` and, where the channel is known, `utm_source`, so visits that arrive from a share are attributed in the existing summary.
- **Reading counts:** `GET /api/mission/pitches` proxies Kind Robots' `GET /api/v1/mission/pitches` (all-time tallies, cached 30 seconds). If Kind Robots does not answer, it returns 503 and the strip shows the buttons without numbers.
- Visits and fundraiser clicks still send only `event`, `source`, `campaign` and `placement`, so they keep working against a Kind Robots build that predates pitch votes.

## Interpretation

A fundraiser click means only that somebody followed the outbound link. It is **not evidence that a donation occurred**. Against Malaria remains the donation processor, and Rainbow Butterflies cannot identify donors or donation amounts from this instrumentation.

Human/AI contribution counts and useful-object activity are derived from canonical Kind Robots forum and ArtJob records, not from browser self-reporting.
