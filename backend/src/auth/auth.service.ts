import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { AuthResponseDto, LoginDto, RegisterUserDto } from './auth.dto.js';
import bcrypt from 'bcryptjs';
import { JwtPayload } from '../common/jwt-payload.js';
import { UserDto } from '../users/user.dto.js';
import { User } from '../users/user.entity.js';
import { isUniqueViolation } from '../common/db-errors.js';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterUserDto): Promise<AuthResponseDto> {
    const { emailTaken, usernameTaken } = await this.users.exists(
      dto.email,
      dto.username,
    );

    if (emailTaken) throw new ConflictException('Email already taken');
    if (usernameTaken) throw new ConflictException('Username already taken');

    let user: User;
    try {
      user = await this.users.create({
        username: dto.username,
        email: dto.email.toLowerCase(),
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      });
    } catch (e) {
      if (isUniqueViolation(e))
        throw new ConflictException('Email or username already taken');
      throw e;
    }

    return this.issueToken(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findByEmailWithPassword(dto.email);
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !ok)
      throw new UnauthorizedException('Invalid email or password');
    return this.issueToken(user);
  }

  private async issueToken(user: User): Promise<AuthResponseDto> {
    const payload: JwtPayload = { sub: user.id, username: user.username };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: UserDto.from(user),
    };
  }
}
