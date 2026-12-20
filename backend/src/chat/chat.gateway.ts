import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { JwtPayload } from '../common/jwt-payload.js';
import { corsOrigin } from '../common/cors.js';

@WebSocketGateway({ cors: { origin: corsOrigin() } })
export class ChatGateway implements OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  private server: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = client.handshake.auth?.token as string | undefined;
    try {
      if (!token) throw new Error('missing token');
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      client.data.userId = payload.sub;
      await client.join(this.room(payload.sub));
    } catch {
      this.logger.debug(`Rejected socket ${client.id}: invalid token`);
      client.emit('error', { message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  emitTo(userIds: string[], event: string, payload: unknown): void {
    this.server.to(userIds.map((id) => this.room(id))).emit(event, payload);
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    this.server.to(this.room(userId)).emit(event, payload);
  }

  private room(userId: string): string {
    return `user:${userId}`;
  }
}
