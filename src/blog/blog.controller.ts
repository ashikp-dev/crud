import { Controller, Get, Res, HttpStatus, Param, NotFoundException, Post, Body, Put, Query, Delete, Req } from '@nestjs/common';
import { BlogService } from './blog.service';
import { CreatePostDTO } from './dto/create-post.dto';
import { ValidateObjectId } from '../shared/pipes/validate-object-id.pipes';

@Controller('blog')
export class BlogController {

  constructor(private blogService: BlogService) { }

  // Fetch all posts
  @Get('posts')
  async getPosts(@Res() res, @Query('page') page, @Query('limit') limit) {
    const posts = await this.blogService.getPosts(page, limit);
    res.locals.sentinel = { recordCount: posts.length, table: 'posts' };
    return res.status(HttpStatus.OK).json(posts);
  }

  @Get('search')
  async searchPosts(@Res() res, @Query('q') query: string) {
    const posts = await this.blogService.searchPosts(query);
    res.locals.sentinel = { recordCount: posts.length, table: 'posts' };
    return res.status(HttpStatus.OK).json(posts);
  }

  // Fetch a particular post using ID
  @Get('post/:postID')
  async getPost(@Res() res, @Param('postID', new ValidateObjectId()) postID) {
    const post = await this.blogService.getPost(postID);
    if (!post) throw new NotFoundException('Post does not exist!');
    res.locals.sentinel = { recordCount: 1, table: 'posts' };
    return res.status(HttpStatus.OK).json(post);

  }

  // Submit a post
  @Post('/post')
  async addPost(@Req() req, @Res() res, @Body() createPostDTO: CreatePostDTO) {
    const newPost = await this.blogService.addPost(req.user.sub, createPostDTO);
    return res.status(HttpStatus.OK).json({
      message: "Post has been submitted successfully!",
      post: newPost
    })
  }


  // Edit a particular post using ID
  @Put('/edit')
  async editPost(
    @Req() req,
    @Res() res,
    @Query('postID', new ValidateObjectId()) postID,
    @Body() createPostDTO: CreatePostDTO
  ) {
    const editedPost = await this.blogService.editPost(req.user.sub, postID, createPostDTO);
    if (!editedPost) throw new NotFoundException('Post does not exist!');
    return res.status(HttpStatus.OK).json({
      message: 'Post has been successfully updated',
      post: editedPost
    })
  }

  // Delete a post using ID
  @Delete('/delete')
  async deletePost(@Req() req, @Res() res, @Query('postID', new ValidateObjectId()) postID) {
    const deletedPost = await this.blogService.deletePost(req.user.sub, postID);
    if (!deletedPost) throw new NotFoundException('Post does not exist!');
    return res.status(HttpStatus.OK).json({
      message: 'Post has been deleted!',
      post: deletedPost
    })
  }
}
