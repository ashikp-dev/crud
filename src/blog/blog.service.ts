import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Post } from './interfaces/post.interface';
import { CreatePostDTO, readPostInput } from './dto/create-post.dto';

const MAX_PAGE_SIZE = 100;

@Injectable()
export class BlogService {

  constructor(@InjectModel('Post') private readonly postModel: Model<Post>) { }

  async searchPosts(query: string): Promise<Post[]> {
    const term = typeof query === 'string' ? query.trim() : '';
    if (!term || term.length > 100) {
      throw new BadRequestException('Search query must be between 1 and 100 characters.');
    }

    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const posts = await this.postModel.find({
      $or: ['title', 'description', 'body', 'author'].map(field => ({
        [field]: { $regex: escapedTerm, $options: 'i' },
      })),
    }).limit(50).exec();
    return posts;
  }

  // Returns at most MAX_PAGE_SIZE posts per call; use ?page= and ?limit= to walk the collection.
  async getPosts(page?: any, limit?: any): Promise<Post[]> {
    const size = Math.min(this.positiveInt(limit, MAX_PAGE_SIZE), MAX_PAGE_SIZE);
    const skip = (Math.min(this.positiveInt(page, 1), 100000) - 1) * size;
    const posts = await this.postModel.find().sort({ _id: 1 }).skip(skip).limit(size).exec();
    return posts;
  }

  async getPost(postID): Promise<Post> {
    const post = await this.postModel
      .findById(postID)
      .exec();
    return post;
  }

  async addPost(userId: string, createPostDTO: CreatePostDTO): Promise<Post> {
    const fields = readPostInput(createPostDTO, true);
    const newPost = new this.postModel({ ...fields, owner: userId });
    return newPost.save();
  }

  // Returns null when the post does not exist, and throws when it belongs to someone else.
  async editPost(userId: string, postID, createPostDTO: CreatePostDTO): Promise<Post> {
    const fields = readPostInput(createPostDTO, false);
    if (!(await this.assertOwner(userId, postID))) return null;
    const editedPost = await this.postModel
      .findOneAndUpdate({ _id: postID, owner: userId }, { $set: fields }, { new: true, runValidators: true });
    return editedPost;
  }

  async deletePost(userId: string, postID): Promise<any> {
    if (!(await this.assertOwner(userId, postID))) return null;
    const deletedPost = await this.postModel
      .findOneAndDelete({ _id: postID, owner: userId });
    return deletedPost;
  }

  private async assertOwner(userId: string, postID): Promise<boolean> {
    const post = await this.postModel.findById(postID).select('owner').exec();
    if (!post) return false;
    if (!post.owner || String(post.owner) !== String(userId)) {
      throw new ForbiddenException('You can only modify your own posts.');
    }
    return true;
  }

  private positiveInt(value: any, fallback: number): number {
    const n = typeof value === 'string' && /^\d{1,9}$/.test(value) ? Number(value) : NaN;
    return n >= 1 ? n : fallback;
  }

}
