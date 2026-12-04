import { BadRequestException } from '@nestjs/common';
import { Model } from 'mongoose';
import { BlogService } from './blog.service';
import { Post } from './interfaces/post.interface';

describe('BlogService', () => {
  describe('searchPosts', () => {
    const posts = [{ title: 'Search result' }] as Post[];
    let service: BlogService;
    let find: jest.Mock;
    let limit: jest.Mock;

    beforeEach(() => {
      const exec = jest.fn().mockResolvedValue(posts);
      limit = jest.fn().mockReturnValue({ exec });
      find = jest.fn().mockReturnValue({ limit });
      service = new BlogService({ find } as Model<Post>);
    });

    it('searches post text literally and limits results', async () => {
      await service.searchPosts('a+b').then(result => expect(result).toBe(posts));
      expect(find).toHaveBeenCalledWith({
        $or: ['title', 'description', 'body', 'author'].map(field => ({
          [field]: { $regex: 'a\\+b', $options: 'i' },
        })),
      });
      expect(limit).toHaveBeenCalledWith(50);
    });

    it('rejects empty or oversized queries without searching', async () => {
      const expectBadQuery = (query: string) => service.searchPosts(query).then(
        () => { throw new Error('Expected an invalid search query to be rejected.'); },
        error => expect(error instanceof BadRequestException).toBe(true),
      );
      await expectBadQuery('   ');
      await expectBadQuery(new Array(102).join('x'));
      expect(find).not.toHaveBeenCalled();
    });
  });
});
