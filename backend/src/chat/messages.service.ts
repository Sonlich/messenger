import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Attachment } from './entity/attachment.entity.js';
import { ChatGateway } from './chat.gateway.js';
import { ConversationsService } from './conversations.service.js';
import {
  DEFAULT_PAGE_SIZE,
  DeletedMessageDto,
  MessageDto,
  MessagesQueryDto,
} from './dto/chat.dto.js';
import { Message } from './entity/message.entity.js';
import { decodeOriginalName, removeStoredFiles } from './storage.js';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    @InjectRepository(Attachment)
    private readonly attachments: Repository<Attachment>,
    private readonly conversations: ConversationsService,
    private readonly gateway: ChatGateway,
  ) {}

  async list(
    conversationId: string,
    userId: string,
    query: MessagesQueryDto,
  ): Promise<MessageDto[]> {
    await this.conversations.getForParticipant(conversationId, userId);
    const page = await this.messages.find({
      where: {
        conversationId,
        ...(query.before
          ? { createdAt: LessThan(new Date(query.before)) }
          : {}),
      },
      relations: { attachments: true },
      order: { createdAt: 'DESC' },
      take: query.limit ?? DEFAULT_PAGE_SIZE,
    });
    return page.reverse().map((m) => MessageDto.from(m));
  }

  async send(
    conversationId: string,
    senderId: string,
    text: string | undefined,
    files: Express.Multer.File[] = [],
  ): Promise<MessageDto> {
    const conversation = await this.conversations.getForParticipant(
      conversationId,
      senderId,
    );
    const trimmed = (text ?? '').trim();
    if (!trimmed && files.length === 0) {
      throw new BadRequestException(
        'Message must contain text or at least one file',
      );
    }

    const saved = await this.messages.save(
      this.messages.create({
        conversationId,
        senderId,
        text: trimmed,
        editedAt: null,
        attachments: files.map((file) =>
          this.attachments.create({
            originalName: decodeOriginalName(file.originalname),
            storedName: file.filename,
            mimeType: file.mimetype,
            size: file.size,
          }),
        ),
      }),
    );
    await this.conversations.touch(conversationId);

    const dto = MessageDto.from(saved);
    this.gateway.emitTo(
      this.conversations.participants(conversation),
      'message:new',
      dto,
    );
    return dto;
  }

  async edit(
    messageId: string,
    userId: string,
    text: string,
  ): Promise<MessageDto> {
    const message = await this.getOwn(messageId, userId);
    const trimmed = text.trim();
    if (!trimmed && message.attachments.length === 0) {
      throw new BadRequestException(
        'Text cannot be empty for a message without files',
      );
    }
    message.text = trimmed;
    message.editedAt = new Date();
    const dto = MessageDto.from(await this.messages.save(message));

    this.gateway.emitTo(
      await this.participantsOf(message),
      'message:updated',
      dto,
    );
    return dto;
  }

  async remove(messageId: string, userId: string): Promise<DeletedMessageDto> {
    const message = await this.getOwn(messageId, userId);
    const conversation = await this.conversations.getForParticipant(
      message.conversationId,
      userId,
    );
    const storedNames = message.attachments.map(
      (attachment) => attachment.storedName,
    );

    await this.messages.remove(message);
    await removeStoredFiles(storedNames);

    const participants = this.conversations.participants(conversation);
    const payload: DeletedMessageDto = {
      id: messageId,
      conversationId: conversation.id,
    };
    this.gateway.emitTo(participants, 'message:deleted', payload);

    await Promise.all(
      participants.map(async (participantId) =>
        this.gateway.emitToUser(
          participantId,
          'conversation:updated',
          await this.conversations.toDto(conversation, participantId),
        ),
      ),
    );
    return payload;
  }

  async getAttachmentForUser(
    attachmentId: string,
    userId: string,
  ): Promise<Attachment> {
    const attachment = await this.attachments.findOne({
      where: { id: attachmentId },
      relations: { message: true },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');
    await this.conversations.getForParticipant(
      attachment.message.conversationId,
      userId,
    );
    return attachment;
  }

  private async getOwn(messageId: string, userId: string): Promise<Message> {
    const message = await this.messages.findOne({
      where: { id: messageId },
      relations: { attachments: true },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only change your own messages');
    }
    return message;
  }

  private async participantsOf(message: Message): Promise<string[]> {
    const conversation = await this.conversations.getForParticipant(
      message.conversationId,
      message.senderId,
    );
    return this.conversations.participants(conversation);
  }
}
