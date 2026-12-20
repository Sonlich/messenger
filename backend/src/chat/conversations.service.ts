import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PublicUserDto } from '../users/user.dto.js';
import { UsersService } from '../users/users.service.js';
import { Conversation } from './entity/conversation.entity.js';
import { ConversationDto, MessageDto } from './dto/chat.dto.js';
import { Message } from './entity/message.entity.js';
import { isUniqueViolation } from '../common/db-errors.js';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversations: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messages: Repository<Message>,
    private readonly users: UsersService,
  ) {}

  async findOrCreate(
    currentUserId: string,
    peerId: string,
  ): Promise<{ conversation: Conversation; created: boolean }> {
    if (currentUserId === peerId) {
      throw new BadRequestException('You cannot start a chat with yourself');
    }
    await this.users.findById(peerId);

    const [userAId, userBId] = [currentUserId, peerId].sort();
    const existing = await this.conversations.findOneBy({ userAId, userBId });
    if (existing) return { conversation: existing, created: false };

    try {
      const conversation = await this.conversations.save(
        this.conversations.create({ userAId, userBId }),
      );
      return { conversation, created: true };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const conversation = await this.conversations.findOneByOrFail({
        userAId,
        userBId,
      });
      return { conversation, created: false };
    }
  }

  async getForParticipant(
    conversationId: string,
    userId: string,
  ): Promise<Conversation> {
    const conversation = await this.conversations.findOneBy({
      id: conversationId,
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    if (conversation.userAId !== userId && conversation.userBId !== userId) {
      throw new ForbiddenException(
        'You are not a participant of this conversation',
      );
    }
    return conversation;
  }

  async listForUser(userId: string): Promise<ConversationDto[]> {
    const conversations = await this.conversations.find({
      where: [{ userAId: userId }, { userBId: userId }],
      relations: { userA: true, userB: true },
      order: { updatedAt: 'DESC' },
    });
    const ids = conversations.map((conversation) => conversation.id);
    const [lastMessages, unreadCounts] = await Promise.all([
      this.lastMessages(ids),
      this.unreadCounts(ids, userId),
    ]);
    return conversations.map((conversation) =>
      this.buildDto(
        conversation,
        userId,
        lastMessages.get(conversation.id) ?? null,
        unreadCounts.get(conversation.id) ?? 0,
      ),
    );
  }

  async toDto(
    conversation: Conversation,
    viewerId: string,
  ): Promise<ConversationDto> {
    const withUsers =
      conversation.userA && conversation.userB
        ? conversation
        : await this.conversations.findOneOrFail({
            where: { id: conversation.id },
            relations: { userA: true, userB: true },
          });
    const [lastMessages, unreadCounts] = await Promise.all([
      this.lastMessages([withUsers.id]),
      this.unreadCounts([withUsers.id], viewerId),
    ]);
    return this.buildDto(
      withUsers,
      viewerId,
      lastMessages.get(withUsers.id) ?? null,
      unreadCounts.get(withUsers.id) ?? 0,
    );
  }

  async touch(conversationId: string): Promise<void> {
    await this.conversations.update(
      { id: conversationId },
      { updatedAt: new Date() },
    );
  }

  async markRead(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.getForParticipant(conversationId, userId);

    const now = () => 'now()';
    const keepUpdatedAt = () => '"updated_at"';

    await this.conversations.update(
      { id: conversation.id },
      conversation.userAId === userId
        ? { userALastReadAt: now, updatedAt: keepUpdatedAt }
        : { userBLastReadAt: now, updatedAt: keepUpdatedAt },
    );
  }

  participants(conversation: Conversation): string[] {
    return [conversation.userAId, conversation.userBId];
  }

  private buildDto(
    conversation: Conversation,
    viewerId: string,
    lastMessage: Message | null,
    unreadCount: number,
  ): ConversationDto {
    const peer =
      conversation.userAId === viewerId
        ? conversation.userB
        : conversation.userA;
    return {
      id: conversation.id,
      peer: PublicUserDto.from(peer),
      lastMessage: lastMessage ? MessageDto.from(lastMessage) : null,
      unreadCount,
      updatedAt: conversation.updatedAt,
    };
  }

  private async lastMessages(
    conversationIds: string[],
  ): Promise<Map<string, Message>> {
    if (conversationIds.length === 0) return new Map();
    const rows = await this.messages
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.attachments', 'a')
      .where('m.conversationId IN (:...ids)', { ids: conversationIds })
      .andWhere((qb) => {
        const latest = qb
          .subQuery()
          .select('MAX(latest.createdAt)')
          .from(Message, 'latest')
          .where('latest.conversationId = m.conversationId')
          .getQuery();
        return `m.createdAt = ${latest}`;
      })
      .getMany();
    return new Map(rows.map((m) => [m.conversationId, m]));
  }

  private async unreadCounts(
    conversationIds: string[],
    viewerId: string,
  ): Promise<Map<string, number>> {
    if (conversationIds.length === 0) return new Map();

    const rows = await this.messages
      .createQueryBuilder('m')
      .innerJoin('m.conversation', 'c')
      .select('m.conversationId', 'conversationId')
      .addSelect('COUNT(*)', 'count')
      .where('m.conversationId IN (:...ids)', { ids: conversationIds })
      .andWhere('m.senderId != :viewerId', { viewerId })
      .andWhere(
        `m.createdAt > COALESCE(
          CASE WHEN c.userAId = :viewerId
            THEN c.userALastReadAt
            ELSE c.userBLastReadAt
          END,
          'epoch'::timestamptz
        )`,
      )
      .groupBy('m.conversationId')
      .getRawMany<{ conversationId: string; count: string }>();

    return new Map(rows.map((row) => [row.conversationId, Number(row.count)]));
  }
}
