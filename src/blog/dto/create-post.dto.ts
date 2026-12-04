import { BadRequestException } from '@nestjs/common';

export class CreatePostDTO {
  readonly title?: string;
  readonly description?: string;
  readonly body?: string;
  readonly author?: string;
  readonly date_posted?: string;
}

// The only fields a client may set, with their maximum lengths. Anything else in the body is dropped.
const FIELD_LIMITS = {
  title: 200,
  description: 1000,
  body: 50000,
  author: 100,
  date_posted: 40,
};
const REQUIRED_ON_CREATE = ['title', 'body'];

// Copies the allowed fields out of an untrusted request body, rejecting non-string values
// (which could otherwise carry MongoDB operators) and oversized ones.
export function readPostInput(input: any, requireAll: boolean): CreatePostDTO {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new BadRequestException('Request body must be a JSON object.');
  }
  const post = {};
  for (const field of Object.keys(FIELD_LIMITS)) {
    const value = input[field];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.length > FIELD_LIMITS[field]) {
      throw new BadRequestException(`${field} must be a string of at most ${FIELD_LIMITS[field]} characters.`);
    }
    post[field] = value;
  }
  if (requireAll) {
    for (const field of REQUIRED_ON_CREATE) {
      if (!post[field] || !post[field].trim()) throw new BadRequestException(`${field} is required.`);
    }
  } else if (!Object.keys(post).length) {
    throw new BadRequestException('Nothing to update.');
  }
  return post;
}
