import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { MessagesService } from './messages.service.js';

function setup(message?: Partial<Record<string, unknown>>) {
  const messages = {
    findOne: vi.fn().mockResolvedValue(message ?? null),
    save: vi.fn(async (m) => ({ ...m, id: 'm1', createdAt: new Date() })),
    create: vi.fn((m) => m),
    remove: vi.fn(),
  };
  const attachments = { create: vi.fn((a) => a), findOne: vi.fn() };
  const conversations = {
    getForParticipant: vi
      .fn()
      .mockResolvedValue({ id: 'c1', userAId: 'u1', userBId: 'u2' }),
    participants: vi.fn(() => ['u1', 'u2']),
    touch: vi.fn(),
    toDto: vi.fn(),
  };
  const gateway = { emitTo: vi.fn(), emitToUser: vi.fn() };
  const service = new MessagesService(
    messages as never,
    attachments as never,
    conversations as never,
    gateway as never,
  );
  return { service, messages, gateway };
}

describe('MessagesService', () => {
  it('rejects an empty message without files', async () => {
    const { service } = setup();
    await expect(service.send('c1', 'u1', '   ', [])).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('broadcasts a new message to both participants', async () => {
    const { service, gateway } = setup();
    await service.send('c1', 'u1', 'hi', []);
    expect(gateway.emitTo).toHaveBeenCalledWith(
      ['u1', 'u2'],
      'message:new',
      expect.anything(),
    );
  });

  it('forbids editing someone else’s message', async () => {
    const { service } = setup({ id: 'm1', senderId: 'u2', attachments: [] });
    await expect(service.edit('m1', 'u1', 'new')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('forbids deleting someone else’s message', async () => {
    const { service } = setup({ id: 'm1', senderId: 'u2', attachments: [] });
    await expect(service.remove('m1', 'u1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('accepts a message that has only files', async () => {
    const { service, messages } = setup();
    const file = {
      originalname: 'a.txt',
      filename: 'stored.txt',
      mimetype: 'text/plain',
      size: 1,
    };
    await service.send('c1', 'u1', undefined, [file as never]);
    expect(messages.save).toHaveBeenCalled();
  });

  it('does not let an edit leave a message without text and files', async () => {
    const { service } = setup({ id: 'm1', senderId: 'u1', attachments: [] });
    await expect(service.edit('m1', 'u1', '   ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
