import { Injectable, MiddlewareFunction, NestMiddleware } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import * as dotenv from 'dotenv';
dotenv.config();

const ALGORITHM = 'HS256';

export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
  }
  return secret;
}

// Signs an access token. `sub` is the user id, `sid` identifies this login session.
export function signToken(userId: string, claims: { email: string, sid: string }): string {
  return jwt.sign(claims, jwtSecret(), {
    algorithm: ALGORITHM,
    subject: userId,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });
}

// Returns the verified token payload, null when no bearer token was sent, and throws when it is invalid.
export function verifyRequest(req): any {
  const header = req.headers && req.headers.authorization;
  if (typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (!/^Bearer$/i.test(scheme) || !token) return null;
  const payload: any = jwt.verify(token, jwtSecret(), { algorithms: [ALGORITHM] });
  // Routes rely on `sub` being the user id, so refuse tokens that do not carry one.
  if (!payload || typeof payload.sub !== 'string' || !/^[0-9a-fA-F]{24}$/.test(payload.sub)) {
    throw new Error('Token has no valid subject.');
  }
  return payload;
}

// Sets req.user when a valid token is sent; never rejects. Used ahead of Sentinel so it can identify the caller.
export function optionalAuth(req, res, next) {
  try {
    const user = verifyRequest(req);
    if (user) req.user = user;
  } catch {
    // Invalid tokens are rejected on protected routes by AuthenticationMiddleware.
  }
  next();
}

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  resolve(): MiddlewareFunction {
    return (req, res, next) => {
      let user;
      try {
        user = verifyRequest(req);
      } catch {
        return res.status(401).send({ message: 'Invalid or expired token' });
      }
      if (!user) {
        return res.status(401).send({ message: 'No authorization token was found' });
      }
      req.user = user;
      next();
    };
  }
}
