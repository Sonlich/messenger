import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { Attachment } from './entity/attachment.entity.js';
import { ChatGateway } from './chat.gateway.js';
import { Conversation } from './entity/conversation.entity.js';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';
import { Message } from './entity/message.entity.js';
import {
  AttachmentsController,
  MessagesController,
} from './messages.controller.js';
import { MessagesService } from './messages.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message, Attachment]),
    UsersModule,
  ],
  controllers: [
    ConversationsController,
    MessagesController,
    AttachmentsController,
  ],
  providers: [ConversationsService, MessagesService, ChatGateway],
})
export class ChatModule {}
