import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import type { AuthUser } from '../common/jwt-payload.js';
import {
  DeletedMessageDto,
  EditMessageDto,
  MessageDto,
} from './dto/chat.dto.js';
import { MessagesService } from './messages.service.js';
import { INLINE_IMAGE_TYPES, storedPath } from './storage.js';

@ApiTags('messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Patch(':id')
  @ApiOperation({ summary: 'Edit message' })
  @ApiOkResponse({ type: MessageDto })
  edit(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditMessageDto,
  ): Promise<MessageDto> {
    return this.messages.edit(id, user.id, dto.text);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete your message' })
  @ApiOkResponse({ type: DeletedMessageDto })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeletedMessageDto> {
    return this.messages.remove(id, user.id);
  }
}

@ApiTags('attachments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly messages: MessagesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Download an attachment' })
  @ApiQuery({
    name: 'download',
    required: false,
    description: 'Set to 1 to always download instead of opening inline',
  })
  @ApiProduces('application/octet-stream')
  async download(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const attachment = await this.messages.getAttachmentForUser(id, user.id);
    const inline =
      download !== '1' && INLINE_IMAGE_TYPES.has(attachment.mimeType);

    res.setHeader(
      'Content-Type',
      inline ? attachment.mimeType : 'application/octet-stream',
    );
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self'; sandbox",
    );
    res.sendFile(storedPath(attachment.storedName));
  }
}
