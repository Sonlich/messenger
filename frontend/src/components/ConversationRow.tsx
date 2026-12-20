import type { Conversation } from "../api/types";
import { formatListDate } from "../lib/format";
import { Avatar } from "./ui";
import cn from "classnames";

type ConversationRowProps = {
  conversation: Conversation;
  myId: string;
  active: boolean;
  onOpen: (conversationId: string) => void;
};

const previewOf = (conversation: Conversation, myId: string): string => {
  const message = conversation.lastMessage;
  if (!message) return "No messages yet";

  const prefix = message.senderId === myId ? "You: " : "";
  if (message.text) return prefix + message.text;

  const fileCount = message.attachments.length;
  const filesLabel =
    fileCount === 1
      ? message.attachments[0].originalName
      : `${fileCount} files`;
  return prefix + filesLabel;
};

const MAX_BADGE_COUNT = 99;

export const ConversationRow = ({
  conversation,
  myId,
  active,
  onOpen,
}: ConversationRowProps) => {
  const { peer, lastMessage, unreadCount } = conversation;
  const hasUnread = unreadCount > 0;

  return (
    <button
      type="button"
      onClick={() => onOpen(conversation.id)}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl p-2.5 text-left",
        active ? "bg-indigo-50" : "hover:bg-slate-50",
      )}
    >
      <Avatar id={peer.id} name={peer.username} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex justify-between gap-2">
          <span className="truncate text-[15px] font-semibold text-slate-900">
            {peer.username}
          </span>
          <span className="flex-none text-xs text-slate-500">
            {formatListDate(lastMessage?.createdAt ?? conversation.updatedAt)}
          </span>
        </span>
        <span className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              hasUnread ? "font-medium text-slate-900" : "text-slate-600",
            )}
          >
            {previewOf(conversation, myId)}
          </span>
          {hasUnread && (
            <span
              aria-label={`${unreadCount} unread messages`}
              className="flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white"
            >
              {unreadCount > MAX_BADGE_COUNT
                ? `${MAX_BADGE_COUNT}+`
                : unreadCount}
            </span>
          )}
        </span>
      </span>
    </button>
  );
};
