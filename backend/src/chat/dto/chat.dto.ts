import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PublicUserDto } from '../../users/user.dto.js';
import type { Attachment } from '../entity/attachment.entity.js';
import type { Message } from '../entity/message.entity.js';

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;
export const MAX_MESSAGE_LENGTH = 4000;

export class CreateConversationDto {
  @ApiProperty({ format: 'uuid', description: 'Interlocutor id' })
  @IsUUID()
  userId: string;
}

export class SendMessageDto {
  @ApiPropertyOptional({ example: 'Hello (:', maxLength: MAX_MESSAGE_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH)
  text?: string;
}

export class EditMessageDto {
  @ApiProperty({ example: 'Edited text', maxLength: MAX_MESSAGE_LENGTH })
  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;
}

export class MessagesQueryDto {
  @ApiPropertyOptional({
    default: DEFAULT_PAGE_SIZE,
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number;

  @ApiPropertyOptional({
    description:
      'Return messages older than this ISO date (for loading history)',
  })
  @IsOptional()
  @IsDateString()
  before?: string;
}

export class AttachmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'docs.pdf' })
  originalName: string;

  @ApiProperty({ example: 'application/pdf' })
  mimeType: string;

  @ApiProperty({ example: 1048576 })
  size: number;

  @ApiProperty({
    example: '/api/attachments/<id>',
    description: 'Requires the Authorization header',
  })
  url: string;

  static from(attachment: Attachment): AttachmentDto {
    return {
      id: attachment.id,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      url: `/api/attachments/${attachment.id}`,
    };
  }
}

export class MessageDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  conversationId: string;

  @ApiProperty({ format: 'uuid' })
  senderId: string;

  @ApiProperty()
  text: string;

  @ApiProperty({ type: AttachmentDto, isArray: true })
  attachments: AttachmentDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ nullable: true, type: Date })
  editedAt: Date | null;

  static from(message: Message): MessageDto {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      text: message.text,
      attachments: (message.attachments ?? []).map((a) =>
        AttachmentDto.from(a),
      ),
      createdAt: message.createdAt,
      editedAt: message.editedAt,
    };
  }
}

export class ConversationDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: PublicUserDto, description: 'Interlocutor' })
  peer: PublicUserDto;

  @ApiProperty({ type: MessageDto, nullable: true })
  lastMessage: MessageDto | null;

  @ApiProperty({
    example: 3,
    description: 'Messages from the peer I have not read',
  })
  unreadCount: number;

  @ApiProperty()
  updatedAt: Date;
}

export class DeletedMessageDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  conversationId: string;
}
