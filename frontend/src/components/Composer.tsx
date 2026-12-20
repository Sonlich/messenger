import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { MAX_FILE_SIZE, MAX_FILES, MAX_MESSAGE_LENGTH } from "../api/client";
import { formatSize } from "../lib/format";
import { PaperclipIcon } from "./icons";
import { useChatStore } from "../stores/chatStore";
import { useShallow } from "zustand/react/shallow";
import { useAutoResize } from "../lib/useAutoResize.ts";
import { PendingFiles } from "./PendingFiles.tsx";
import { fieldFocus } from "./ui/styles.ts";
import cn from "classnames";

type ComposerProps = { onBeforeSend: () => void };
export const Composer = ({ onBeforeSend }: ComposerProps) => {
  const { editing, send, saveEdit, cancelEdit } = useChatStore(
    useShallow((s) => ({
      editing: s.editing,
      send: s.send,
      saveEdit: s.saveEdit,
      cancelEdit: s.cancelEdit,
    })),
  );

  const [text, setText] = useState(editing?.text ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useAutoResize(textareaRef, text);

  useEffect(() => {
    if (editing) textareaRef.current?.focus();
  }, [editing]);

  const trimmedText = text.trim();
  const hasFiles = editing ? editing.attachments.length > 0 : files.length > 0;
  const canSubmit = trimmedText.length > 0 || hasFiles;

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const tooBig = picked.find((file) => file.size > MAX_FILE_SIZE);
    if (tooBig) {
      setError(`${tooBig.name} is larger than ${formatSize(MAX_FILE_SIZE)}`);
      return;
    }
    const nextFiles = [...files, ...picked];
    if (nextFiles.length > MAX_FILES) {
      setError(`You can attach up to ${MAX_FILES} files`);
      return;
    }
    setError(null);
    setFiles(nextFiles);
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSubmit || sending) return;
    setSending(true);
    setError(null);
    try {
      if (editing) {
        await saveEdit(editing, trimmedText);
      } else {
        onBeforeSend();
        await send(trimmedText, files);
        setText("");
        setFiles([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSubmit();
    }
    if (e.key === "Escape" && editing) cancelEdit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 border-t border-slate-200 bg-white px-4 pt-3 pb-4 md:px-6"
    >
      {editing && (
        <div className="flex items-center justify-between rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
          <span>Editing message</span>
          <button
            type="button"
            onClick={cancelEdit}
            className="rounded-md px-2 py-1 font-semibold hover:bg-indigo-100"
          >
            Cancel
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <PendingFiles
        files={files}
        onRemove={(index) =>
          setFiles((current) => current.filter((_, i) => i !== index))
        }
      />
      <div className="flex items-end gap-2.5">
        {!editing && (
          <>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach files"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <PaperclipIcon className="h-5 w-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </>
        )}
        <label htmlFor="composer" className="sr-only">
          Message
        </label>
        <textarea
          id="composer"
          ref={textareaRef}
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={(e) => {
            if (!editing && e.clipboardData.files.length)
              addFiles(e.clipboardData.files);
          }}
          placeholder="Write a message…"
          className={cn(
            "min-h-11 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50",
            "px-3.5 py-2.5 text-sm leading-snug",
            fieldFocus,
          )}
        />
        <button
          type="submit"
          disabled={!canSubmit || sending}
          className="h-11 flex-none rounded-lg bg-indigo-600 px-4 text-[15px] font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {editing ? "Save" : "Send"}
        </button>
      </div>
    </form>
  );
};
