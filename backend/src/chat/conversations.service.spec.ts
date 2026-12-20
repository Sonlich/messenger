import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConversationsService } from './conversations.service.js';

function setup(existing: object | null = null) {
  const conversations = {
    findOneBy: vi.fn().mockResolvedValue(existing),
    create: vi.fn((data) => data),
    save: vi.fn(async (data) => ({ id: 'c1', ...data })),
    update: vi.fn(),
  };
  const users = { findById: vi.fn().mockResolvedValue({ id: 'u2' }) };
  const service = new ConversationsService(
    conversations as never,
    {} as never,
    users as never,
  );
  return { service, conversations };
}

describe('ConversationsService', () => {
  it('does not let a user start a chat with themselves', async () => {
    const { service } = setup();
    await expect(service.findOrCreate('u1', 'u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('stores the pair in the same order no matter who starts the chat', async () => {
    const { service, conversations } = setup();
    await service.findOrCreate('u2', 'u1');
    expect(conversations.save).toHaveBeenCalledWith({
      userAId: 'u1',
      userBId: 'u2',
    });
  });

  it('returns the existing conversation instead of creating a second one', async () => {
    const existing = { id: 'c1', userAId: 'u1', userBId: 'u2' };
    const { service, conversations } = setup(existing);
    const result = await service.findOrCreate('u1', 'u2');
    expect(result).toEqual({ conversation: existing, created: false });
    expect(conversations.save).not.toHaveBeenCalled();
  });

  it('hides a conversation from people who are not in it', async () => {
    const { service } = setup({ id: 'c1', userAId: 'u1', userBId: 'u2' });
    await expect(service.getForParticipant('c1', 'u3')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets only a participant mark a conversation as read', async () => {
    const { service, conversations } = setup({
      id: 'c1',
      userAId: 'u1',
      userBId: 'u2',
    });

    await expect(service.markRead('c1', 'u3')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(conversations.update).not.toHaveBeenCalled();

    await service.markRead('c1', 'u2');
    expect(conversations.update).toHaveBeenCalledWith(
      { id: 'c1' },
      expect.objectContaining({ userBLastReadAt: expect.any(Function) }),
    );
  });
});
