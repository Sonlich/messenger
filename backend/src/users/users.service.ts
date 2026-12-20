import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Not, Repository } from 'typeorm';
import { User } from './user.entity.js';
import { escapeLike } from '../common/like.js';

const SEARCH_RESULTS_LIMIT = 20;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  async exists(email: string, username: string) {
    const [emailTaken, usernameTaken] = await Promise.all([
      this.users.exists({ where: { email: email.toLowerCase() } }),
      this.users.exists({ where: { username: ILike(escapeLike(username)) } }),
    ]);
    return { emailTaken, usernameTaken };
  }

  create(data: Pick<User, 'username' | 'email' | 'passwordHash'>) {
    return this.users.save(this.users.create(data));
  }

  search(currentUserId: string, query: string): Promise<User[]> {
    return this.users.find({
      where: [
        { id: Not(currentUserId), username: ILike(`%${escapeLike(query)}%`) },
        { id: Not(currentUserId), email: query.toLowerCase() },
      ],
      order: { username: 'ASC' },
      take: SEARCH_RESULTS_LIMIT,
    });
  }
}
