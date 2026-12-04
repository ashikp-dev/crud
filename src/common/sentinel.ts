// The SDK's type definitions need a newer TypeScript than this project uses, so load it untyped.
// tslint:disable-next-line:no-var-requires
const { sentinel } = require('@sentinelai/node');

let guard = null;

// Creates the SentinelAI middleware, or returns null when SENTINEL_DSN is not configured.
export function initSentinel() {
  if (!process.env.SENTINEL_DSN) return null;
  guard = sentinel({
    dsn: process.env.SENTINEL_DSN,
    // Our access tokens carry the user id in `sub` and the login session in `sid`.
    identify: (req) => ({
      actor: req.user && req.user.sub,
      sessionId: req.user && req.user.sid,
    }),
  });
  return guard;
}

// Reports a login attempt to SentinelAI (no-op when it is disabled).
export function trackLogin(req, success: boolean, email?: string) {
  if (guard) guard.client.trackLogin(req, success, typeof email === 'string' ? email : undefined);
}
