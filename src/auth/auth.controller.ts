import { Body, Controller, Get, HttpCode, Post, Req, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDTO, SignupDTO } from './dto/credentials.dto';
import { trackLogin } from '../common/sentinel';

@Controller('auth')
export class AuthController {

  constructor(private authService: AuthService) { }

  // Create an account and return an access token
  @Post('signup')
  async signup(@Body() body: SignupDTO) {
    return this.authService.signup(body || ({} as SignupDTO));
  }

  // Exchange email + password for an access token
  @Post('login')
  @HttpCode(200)
  async login(@Req() req, @Body() body: LoginDTO) {
    try {
      const session = await this.authService.login(body || ({} as LoginDTO));
      trackLogin(req, true, session.user.email);
      return session;
    } catch (err) {
      if (err instanceof UnauthorizedException) trackLogin(req, false, body && body.email);
      throw err;
    }
  }

  // Current user (requires a bearer token)
  @Get('me')
  async me(@Req() req) {
    return this.authService.getProfile(req.user.sub);
  }
}
