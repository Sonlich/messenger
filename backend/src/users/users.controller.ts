import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import type { AuthUser } from '../common/jwt-payload.js';
import { PublicUserDto, SearchUsersQueryDto, UserDto } from './user.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOkResponse({ type: UserDto })
  async me(@CurrentUser() user: AuthUser): Promise<UserDto> {
    return UserDto.from(await this.users.findById(user.id));
  }

  @Get()
  @ApiOkResponse({
    type: PublicUserDto,
    isArray: true,
  })
  async search(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchUsersQueryDto,
  ): Promise<PublicUserDto[]> {
    const found = await this.users.search(user.id, query.search);
    return found.map((u) => PublicUserDto.from(u));
  }
}
