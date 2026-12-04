import * as mongoose from 'mongoose';

export const BlogSchema = new mongoose.Schema({
  title: { type: String, maxlength: 200 },
  description: { type: String, maxlength: 1000 },
  body: { type: String, maxlength: 50000 },
  author: { type: String, maxlength: 100 },
  date_posted: { type: String, maxlength: 40 },
  // The account that created the post; only this account may edit or delete it.
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
});
