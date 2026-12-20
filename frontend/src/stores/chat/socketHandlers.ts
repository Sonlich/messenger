import { mergeConversation, mergeMessage, sortByActivity } from "./helpers";
import type { GetChat, SetChat, SocketHandlers } from "./state";

export const createSocketHandlers = (
  set: SetChat,
  get: GetChat,
): SocketHandlers => ({
  onMessageNew: (message, mine) => {
    set((state) => mergeMessage(state, message));

    const { conversations, activeId } = get();
    const isKnownConversation = conversations.some(
      (conversation) => conversation.id === message.conversationId,
    );
    if (!isKnownConversation) {
      void get().loadConversations();
      return;
    }

    const isOpen = message.conversationId === activeId;
    const addsUnread = !mine && !isOpen;

    set((state) => ({
      conversations: sortByActivity(
        state.conversations.map((conversation) =>
          conversation.id === message.conversationId
            ? {
                ...conversation,
                lastMessage: message,
                updatedAt: message.createdAt,
                unreadCount: conversation.unreadCount + (addsUnread ? 1 : 0),
              }
            : conversation,
        ),
      ),
    }));

    if (!mine && isOpen) void get().markRead(message.conversationId);
  },

  onMessageUpdated: (message) =>
    set((state) => ({
      ...mergeMessage(state, message),
      editing: state.editing?.id === message.id ? null : state.editing,
      conversations: state.conversations.map((conversation) =>
        conversation.lastMessage?.id === message.id
          ? { ...conversation, lastMessage: message }
          : conversation,
      ),
    })),

  onMessageDeleted: (deleted) =>
    set((state) => ({
      messages: state.messages.filter((message) => message.id !== deleted.id),
      editing: state.editing?.id === deleted.id ? null : state.editing,
    })),

  onConversationNew: (conversation) =>
    set((state) => mergeConversation(state, conversation)),

  onConversationUpdated: (conversation) =>
    set((state) => ({
      conversations: sortByActivity(
        state.conversations.map((item) =>
          item.id === conversation.id ? conversation : item,
        ),
      ),
    })),
});
