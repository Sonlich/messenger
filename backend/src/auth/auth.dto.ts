import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { UserDto } from '../users/user.dto.js';
import { trim } from '../common/trim.js';

export class RegisterUserDto {
  @ApiProperty({ example: 'Sonlich' })
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9_]+$/, {
    message: 'username may contain only letters, numbers, and _',
  })
  username: string;

  @ApiProperty({ example: 'example_mail@example.com' })
  @Transform(trim)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'example_mail@example.com' })
  @Transform(trim)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  password: string;
}

export class AuthResponseDto {
  @ApiProperty({ description: 'JWT for Authorization: Bearer <token>' })
  accessToken: string;

  @ApiProperty({ type: UserDto })
  user: UserDto;
}
