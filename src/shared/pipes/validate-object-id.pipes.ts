import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

@Injectable()
export class ValidateObjectId implements PipeTransform<string> {
  async transform(value: string, metadata: ArgumentMetadata) {
    // Query strings can parse into arrays/objects (?postID[$ne]=x), so insist on a plain 24-char hex string.
    if (typeof value !== 'string' || !OBJECT_ID.test(value)) throw new BadRequestException('Invalid ID!');
    return value;
  }
}
