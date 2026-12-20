import { Fragment, useLayoutEffect, useRef } from "react";
import { formatDay } from "../lib/format";
import { Composer } from "./Composer";
import { ArrowLeftIcon } from "./icons";
import { MessageItem } from "./MessageItem";
import { Avatar } from "./ui";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { useShallow } from "zustand/react/shallow";

const STICK_THRESHOLD_PX = 80;

export const ConversationView = () => {
  const myId = useAuthStore((s) => s.user!.id);
  const conversation = useChatStore((s) =>
    s.conversations.find((c) => c.id === s.activeId),
  );
  const { messages, loading, hasMore, editingId, loadMore, closeConversation } =
    useChatStore(
      useShallow((s) => ({
        messages: s.messages,
        loading: s.messagesLoading,
        hasMore: s.hasMore,
        editingId: s.editing?.id,
        loadMore: s.loadMore,
        closeConversation: s.closeConversation,
      })),
    );

  const scrollerRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const lastId = messages.at(-1)?.id;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller && stickToBottom.current)
      scroller.scrollTop = scroller.scrollHeight;
  }, [lastId, conversation?.id, loading]);

  if (!conversation) return null;

  const handleLoadMore = async () => {
    const scroller = scrollerRef.current;
    const prevHeight = scroller?.scrollHeight ?? 0;
    await loadMore();
    requestAnimationFrame(() => {
      if (scroller) scroller.scrollTop = scroller.scrollHeight - prevHeight;
    });
  };

  return (
    <section
      className="flex h-full min-w-0 flex-1 flex-col"
      aria-label={`Chat with ${conversation.peer.username}`}
    >
      <header className="flex h-[68px] flex-none items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
        <button
          type="button"
          onClick={closeConversation}
          aria-label="Back to chats"
          className="-ml-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <Avatar
          id={conversation.peer.id}
          name={conversation.peer.username}
          size="sm"
        />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-900">
            {conversation.peer.username}
          </p>
        </div>
      </header>

      <div
        ref={scrollerRef}
        onScroll={(e) => {
          const scroller = e.currentTarget;
          stickToBottom.current =
            scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <
            STICK_THRESHOLD_PX;
        }}
        className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 md:p-6"
      >
        {hasMore && (
          <button
            type="button"
            onClick={() => void handleLoadMore()}
            className="self-center rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm hover:text-slate-900"
          >
            Load earlier messages
          </button>
        )}
        {loading && (
          <p className="m-auto text-sm text-slate-500">Loading messages…</p>
        )}
        {!loading && messages.length === 0 && (
          <p className="m-auto text-sm text-slate-500">
            Say hi to {conversation.peer.username}{" "}
          </p>
        )}
        {messages.map((message, index) => {
          const day = formatDay(message.createdAt);
          const showDay =
            index === 0 || formatDay(messages[index - 1].createdAt) !== day;
          return (
            <Fragment key={message.id}>
              {showDay && (
                <div className="self-center rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600">
                  {day}
                </div>
              )}
              <MessageItem message={message} mine={message.senderId === myId} />
            </Fragment>
          );
        })}
      </div>

      <Composer
        key={`${conversation.id}:${editingId ?? "new"}`}
        onBeforeSend={() => {
          stickToBottom.current = true;
        }}
      />
    </section>
  );
};
