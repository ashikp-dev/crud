import { Document } from 'mongoose';

export interface User extends Document {
  readonly _id: any;
  readonly email: string;
  readonly passwordHash: string;
  readonly name?: string;
}
