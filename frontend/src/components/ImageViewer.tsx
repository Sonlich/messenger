import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { downloadAttachment, PREVIEW_IMAGE_TYPES } from "../api/client";
import type { Attachment } from "../api/types";
import { useBlobUrl } from "../lib/useBlobUrl";
import { useChatStore } from "../stores/chatStore";
import { ArrowLeftIcon, XIcon } from "./icons";

type FullImageProps = {
  attachment: Attachment;
};

const FullImage = ({ attachment }: FullImageProps) => {
  const src = useBlobUrl(attachment.url);

  if (!src) return <p className="text-sm text-white/70">Loading…</p>;

  return (
    <img
      src={src}
      alt={attachment.originalName}
      onClick={(e) => e.stopPropagation()}
      className="max-h-full max-w-full object-contain"
    />
  );
};

const navButton =
  "flex-none rounded-full p-2 text-white hover:bg-white/15 disabled:invisible";

export const ImageViewer = () => {
  const { messages, viewerAttachmentId, openViewer, closeViewer } =
    useChatStore(
      useShallow((s) => ({
        messages: s.messages,
        viewerAttachmentId: s.viewerAttachmentId,
        openViewer: s.openViewer,
        closeViewer: s.closeViewer,
      })),
    );

  const images = useMemo(
    () =>
      messages
        .flatMap((message) => message.attachments)
        .filter((attachment) =>
          PREVIEW_IMAGE_TYPES.includes(attachment.mimeType),
        ),
    [messages],
  );

  const index = images.findIndex((image) => image.id === viewerAttachmentId);
  const current = index >= 0 ? images[index] : undefined;
  const previous = index > 0 ? images[index - 1] : undefined;
  const next =
    index >= 0 && index < images.length - 1 ? images[index + 1] : undefined;

  useEffect(() => {
    if (!current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft" && previous) openViewer(previous.id);
      if (e.key === "ArrowRight" && next) openViewer(next.id);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [current, previous, next, openViewer, closeViewer]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.originalName}
      onClick={closeViewer}
      className="fixed inset-0 z-50 flex flex-col bg-black/90"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-white"
      >
        <span className="truncate">{current.originalName}</span>
        <span className="flex flex-none items-center gap-3">
          {images.length > 1 && (
            <span className="text-white/70">
              {index + 1} / {images.length}
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              void downloadAttachment(current.url, current.originalName)
            }
            className="rounded-lg px-3 py-1.5 font-medium hover:bg-white/15"
          >
            Download
          </button>
          <button
            type="button"
            onClick={closeViewer}
            aria-label="Close"
            className="rounded-lg p-1.5 hover:bg-white/15"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </span>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-2 p-4">
        <button
          type="button"
          disabled={!previous}
          onClick={(e) => {
            e.stopPropagation();
            if (previous) openViewer(previous.id);
          }}
          aria-label="Previous image"
          className={navButton}
        >
          <ArrowLeftIcon className="h-6 w-6" />
        </button>

        <div className="flex h-full min-w-0 flex-1 items-center justify-center">
          <FullImage key={current.id} attachment={current} />
        </div>

        <button
          type="button"
          disabled={!next}
          onClick={(e) => {
            e.stopPropagation();
            if (next) openViewer(next.id);
          }}
          aria-label="Next image"
          className={navButton}
        >
          <ArrowLeftIcon className="h-6 w-6 rotate-180" />
        </button>
      </div>
    </div>
  );
};
