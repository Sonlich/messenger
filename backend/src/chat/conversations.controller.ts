import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import type { AuthUser } from '../common/jwt-payload.js';
import { ChatGateway } from './chat.gateway.js';
import { ConversationsService } from './conversations.service.js';
import {
  ConversationDto,
  CreateConversationDto,
  MessageDto,
  MessagesQueryDto,
  SendMessageDto,
} from './dto/chat.dto.js';
import { MessagesService } from './messages.service.js';
import {
  MAX_FILE_SIZE,
  MAX_FILES_PER_MESSAGE,
  uploadStorage,
} from './storage.js';
import { CleanupUploadsInterceptor } from './cleanup-uploads.interceptor.js';

@ApiTags('conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly messages: MessagesService,
    private readonly gateway: ChatGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'My chats, with the most recent ones at the top' })
  @ApiOkResponse({ type: ConversationDto, isArray: true })
  list(@CurrentUser() user: AuthUser): Promise<ConversationDto[]> {
    return this.conversations.listForUser(user.id);
  }

  @Post()
  @ApiOperation({
    summary: "Open a chat with the user (creates one if it doesn't exist yet)",
  })
  @ApiCreatedResponse({ type: ConversationDto })
  async open(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationDto> {
    const { conversation, created } = await this.conversations.findOrCreate(
      user.id,
      dto.userId,
    );
    if (created) {
      this.gateway.emitToUser(
        dto.userId,
        'conversation:new',
        await this.conversations.toDto(conversation, dto.userId),
      );
    }
    return this.conversations.toDto(conversation, user.id);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Message History (from oldest to newest)' })
  @ApiOkResponse({ type: MessageDto, isArray: true })
  listMessages(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: MessagesQueryDto,
  ): Promise<MessageDto[]> {
    return this.messages.list(id, user.id, query);
  }

  @Post(':id/read')
  @HttpCode(204)
  @ApiOperation({ summary: 'Mark the conversation as read up to now' })
  @ApiNoContentResponse()
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.conversations.markRead(id, user.id);
  }

  @Post(':id/messages')
  @ApiOperation({
    summary: `Send a message: text and/or attachment to ${MAX_FILES_PER_MESSAGE} files`,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string', example: 'Here are the documents' },
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
    },
  })
  @ApiCreatedResponse({ type: MessageDto })
  @UseInterceptors(
    CleanupUploadsInterceptor,
    FilesInterceptor('files', MAX_FILES_PER_MESSAGE, {
      storage: uploadStorage,
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  send(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ): Promise<MessageDto> {
    return this.messages.send(id, user.id, dto.text, files);
  }
}
