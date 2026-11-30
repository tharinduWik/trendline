# Premium Content Security

The API resolves Better Auth session state server-side and then checks an active non-free subscription with an unexpired period. Staff access follows existing newsroom policy. Simulated subscriptions are accepted only outside production when `DEMO_MODE=true`; they never authorize production content.

For an unauthorized premium request:

- headline, safe metadata, public image and excerpt may be returned;
- `bodyHtml` and `bodyJson` are absent from the API response;
- the Next.js HTML/RSC payload and preview dialog therefore cannot contain the body;
- JSON-LD omits article body text;
- the response is `private, no-store` with `Vary: Cookie`;
- search, homepage and related DTOs contain cards only.

CSS hiding is never an access control. The entitlement decision happens before serialization. Bookmark ownership is keyed by the authenticated user ID, and saved responses are private/no-store.

Before production, operators must verify real subscription provisioning (Phase 10), rotate previously exposed credentials, test shared-cache behavior at the chosen host, and run a production-mode simulated-entitlement rejection test.
