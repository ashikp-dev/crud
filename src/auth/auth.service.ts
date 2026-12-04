import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { User } from './interfaces/user.interface';
import { LoginDTO, SignupDTO } from './dto/credentials.dto';
import { signToken } from '../common/authentication.middleware';

const BCRYPT_ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

@Injectable()
export class AuthService {

  constructor(@InjectModel('User') private readonly userModel: Model<User>) { }

  async signup(body: SignupDTO) {
    const email = this.readEmail(body);
    const password = body.password;
    // bcrypt only uses the first 72 bytes of a password.
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
      throw new BadRequestException('Password must be between 8 and 72 characters.');
    }
    if (body.name !== undefined && (typeof body.name !== 'string' || body.name.length > 100)) {
      throw new BadRequestException('Name must be a string of at most 100 characters.');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let user: User;
    try {
      user = await this.userModel.create({ email, passwordHash, name: body.name });
    } catch (err) {
      if (err && err.code === 11000) throw new ConflictException('An account with this email already exists.');
      throw err;
    }
    return this.session(user);
  }

  async login(body: LoginDTO) {
    const email = this.readEmail(body);
    const password = body.password;
    if (typeof password !== 'string' || !password) {
      throw new BadRequestException('Password is required.');
    }

    const user = await this.userModel.findOne({ email }).select('+passwordHash').exec();
    const matches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !matches) throw new UnauthorizedException('Invalid email or password.');
    return this.session(user);
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new UnauthorizedException('Account no longer exists.');
    return this.publicUser(user);
  }

  private readEmail(body: { email: string }): string {
    const email = body && typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('A valid email is required.');
    }
    return email;
  }

  private session(user: User) {
    const access_token = signToken(String(user._id), {
      email: user.email,
      sid: randomBytes(16).toString('hex'),
    });
    return { access_token, token_type: 'Bearer', user: this.publicUser(user) };
  }

  private publicUser(user: User) {
    return { id: String(user._id), email: user.email, name: user.name };
  }
}
