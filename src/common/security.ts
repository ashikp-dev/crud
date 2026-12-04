// These packages ship type definitions that need a newer TypeScript than this project uses, so load them untyped.
// tslint:disable-next-line:no-var-requires
const helmet = require('helmet');
// tslint:disable-next-line:no-var-requires
const { rateLimit } = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function limiter(max: number, message: string, extra = {}) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { statusCode: 429, message },
    ...extra,
  });
}

// Security headers, CORS allowlist and rate limits. Call before any body parser or route is registered.
export function applySecurity(app) {
  // Only trust X-Forwarded-For when explicitly told how many proxies sit in front of the app,
  // otherwise clients could spoof their IP and dodge the rate limits.
  if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    app.set('trust proxy', Number.isInteger(hops) ? hops : process.env.TRUST_PROXY);
  }

  app.use(helmet());

  // Cross-origin browser access is denied unless origins are listed in CORS_ORIGINS (comma separated).
  const origins = (process.env.CORS_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
  if (origins.length) {
    app.enableCors({
      origin: origins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    });
  }

  app.use(limiter(Number(process.env.RATE_LIMIT_MAX) || 300, 'Too many requests, please try again later.'));
  // Brute-force / credential-stuffing protection: only failed attempts count against the login limit.
  app.use('/auth/login', limiter(10, 'Too many login attempts, please try again later.', { skipSuccessfulRequests: true }));
  // bcrypt is deliberately slow, so cap account creation per IP.
  app.use('/auth/signup', limiter(10, 'Too many signup attempts, please try again later.'));
}
