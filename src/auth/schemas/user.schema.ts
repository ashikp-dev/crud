import * as mongoose from 'mongoose';

export const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // Excluded from queries unless explicitly selected.
  passwordHash: { type: String, required: true, select: false },
  name: { type: String, trim: true },
}, { timestamps: true });
