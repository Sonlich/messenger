import { ApiProperty } from '@nestjs/swagger';
import { User } from './user.entity.js';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { trim } from '../common/trim.js';

const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_LENGTH = 90;

export class PublicUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Sofiia' })
  username: string;

  static from(user: User): PublicUserDto {
    return {
      id: user.id,
      username: user.username,
    };
  }
}

export class UserDto extends PublicUserDto {
  @ApiProperty({ example: 'example_mail@example.com' })
  email: string;

  static from(user: User): UserDto {
    return {
      ...PublicUserDto.from(user),
      email: user.email,
    };
  }
}

export class SearchUsersQueryDto {
  @ApiProperty({
    description: 'Part of username / exact of email',
    minLength: MIN_SEARCH_LENGTH,
  })
  @Transform(trim)
  @IsString()
  @MinLength(MIN_SEARCH_LENGTH)
  @MaxLength(MAX_SEARCH_LENGTH)
  search: string;
}
