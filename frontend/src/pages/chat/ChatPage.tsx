import { useEffect } from "react";
import { ConversationView } from "../../components/ConversationView";
import { MessageIcon } from "../../components/icons";
import { Sidebar } from "../../components/Sidebar";
import { connectChatSocket } from "../../lib/socket";
import { useAuthStore } from "../../stores/authStore";
import { useChatStore } from "../../stores/chatStore";
import { ImageViewer } from "../../components/ImageViewer.tsx";
import cn from "classnames";

const ChatPage = () => {
  const token = useAuthStore((s) => s.token);
  const myId = useAuthStore((s) => s.user?.id);
  const banner = useChatStore((s) => s.banner);
  const setBanner = useChatStore((s) => s.setBanner);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const hasActive = useChatStore((s) =>
    s.conversations.some((c) => c.id === s.activeId),
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!token || !myId) return;
    return connectChatSocket(token, myId);
  }, [token, myId]);

  return (
    <div className="flex h-dvh flex-col bg-slate-100 text-slate-900">
      {banner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 bg-amber-100 px-4 py-2 text-sm text-amber-900"
        >
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <Sidebar
          className={cn(
            "w-full md:w-[340px] md:flex-none",
            hasActive ? "hidden md:flex" : "flex",
          )}
        />
        {hasActive ? (
          <ConversationView />
        ) : (
          <div className="hidden flex-1 flex-col items-center justify-center gap-3 text-center md:flex">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
              <MessageIcon className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-slate-800">
              Select a chat
            </p>
            <p className="max-w-xs text-sm text-slate-500">
              Pick a conversation on the left or search for a user to start a
              new one.
            </p>
          </div>
        )}
      </div>
      <ImageViewer />
    </div>
  );
};

export default ChatPage;
