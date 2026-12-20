import { downloadAttachment, PREVIEW_IMAGE_TYPES } from "../api/client";
import type { Attachment, Message } from "../api/types";
import { formatSize, formatTime } from "../lib/format";
import { EditIcon, FileIcon, TrashIcon } from "./icons";
import { useBlobUrl } from "../lib/useBlobUrl";
import { useChatStore } from "../stores/chatStore";
import cn from "classnames";

type ImagePreviewProps = {
  attachment: Attachment;
};

type FileChipProps = {
  attachment: Attachment;
  mine: boolean;
};

type MessageItemProps = {
  message: Message;
  mine: boolean;
};

const ImagePreview = ({ attachment }: ImagePreviewProps) => {
  const src = useBlobUrl(attachment.url);
  const openViewer = useChatStore((s) => s.openViewer);

  if (!src)
    return (
      <div
        className="h-40 w-[260px] animate-pulse rounded-lg bg-slate-200"
        aria-label={attachment.originalName}
      />
    );

  return (
    <button
      type="button"
      onClick={() => openViewer(attachment.id)}
      aria-label={`Open ${attachment.originalName}`}
      className="block cursor-zoom-in overflow-hidden rounded-lg"
    >
      <img
        src={src}
        alt={attachment.originalName}
        className="max-h-60 max-w-[260px] object-cover"
      />
    </button>
  );
};

const FileChip = ({ attachment, mine }: FileChipProps) => (
  <button
    type="button"
    onClick={() =>
      void downloadAttachment(attachment.url, attachment.originalName)
    }
    className={cn(
      "flex max-w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm",
      mine
        ? "bg-white/15 text-white hover:bg-white/25"
        : "bg-slate-100 text-slate-800 hover:bg-slate-200",
    )}
  >
    <FileIcon className="h-4 w-4 flex-none" />
    <span className="truncate font-medium">{attachment.originalName}</span>
    <span className="flex-none opacity-80">{formatSize(attachment.size)}</span>
  </button>
);

export const MessageItem = ({ message, mine }: MessageItemProps) => {
  const startEdit = useChatStore((s) => s.startEdit);
  const remove = useChatStore((s) => s.remove);

  return (
    <div
      className={cn(
        "group flex max-w-[80%] flex-col gap-1 md:max-w-[70%]",
        mine ? "items-end self-end" : "items-start self-start",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-2 rounded-2xl px-3.5 py-2.5",
          mine
            ? "rounded-br-sm bg-indigo-600 text-white"
            : "rounded-bl-sm border border-slate-200 bg-white text-slate-900",
        )}
      >
        {message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.attachments.map((attachment) =>
              PREVIEW_IMAGE_TYPES.includes(attachment.mimeType) ? (
                <ImagePreview key={attachment.id} attachment={attachment} />
              ) : (
                <FileChip
                  key={attachment.id}
                  attachment={attachment}
                  mine={mine}
                />
              ),
            )}
          </div>
        )}
        {message.text && (
          <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">
            {message.text}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        {mine && (
          <span className="flex items-center gap-0.5 opacity-100 transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => startEdit(message)}
              aria-label="Edit message"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <EditIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void remove(message)}
              aria-label="Delete message"
              className="rounded-md p-1.5 text-red-700 hover:bg-red-50"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </span>
        )}
        {message.editedAt && <span>edited</span>}
        <time dateTime={message.createdAt}>
          {formatTime(message.createdAt)}
        </time>
      </div>
    </div>
  );
};
