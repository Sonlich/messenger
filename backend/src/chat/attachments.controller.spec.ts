import { AttachmentsController } from './messages.controller.js';

async function requestAttachment(mimeType: string) {
  const messages = {
    getAttachmentForUser: vi.fn().mockResolvedValue({
      mimeType,
      originalName: 'file',
      storedName: 'stored-file',
    }),
  };
  const headers = new Map<string, string>();
  const res = {
    setHeader: (name: string, value: string) => headers.set(name, value),
    sendFile: vi.fn(),
  };

  const controller = new AttachmentsController(messages as never);
  await controller.download(
    { id: 'u1' } as never,
    'a1',
    undefined,
    res as never,
  );
  return headers;
}

describe('AttachmentsController', () => {
  it('shows a png inline', async () => {
    const headers = await requestAttachment('image/png');
    expect(headers.get('Content-Type')).toBe('image/png');
    expect(headers.get('Content-Disposition')).toMatch(/^inline/);
  });

  it('never opens an svg in the browser', async () => {
    const headers = await requestAttachment('image/svg+xml');
    expect(headers.get('Content-Type')).toBe('application/octet-stream');
    expect(headers.get('Content-Disposition')).toMatch(/^attachment/);
  });
});
