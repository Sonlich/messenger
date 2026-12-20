import { api, errorMessage, PAGE_SIZE } from "../../api/client";
import {
  mergeConversation,
  mergeMessage,
  sortByActivity,
  withReadableError,
} from "./helpers";
import {
  type GetChat,
  initialData,
  type SetChat,
  type UserActions,
} from "./state";

export const createUserActions = (set: SetChat, get: GetChat): UserActions => ({
  loadConversations: async () => {
    try {
      set({ conversations: sortByActivity(await api.conversations()) });
    } catch (error) {
      set({ banner: errorMessage(error) });
    } finally {
      set({ listLoading: false });
    }
  },

  openConversation: async (id) => {
    set({
      activeId: id,
      editing: null,
      viewerAttachmentId: null,
      messages: [],
      hasMore: false,
      messagesLoading: true,
    });
    try {
      const page = await api.messages(id);
      if (get().activeId !== id) return;
      set({ messages: page, hasMore: page.length === PAGE_SIZE });
      void get().markRead(id);
    } catch (error) {
      set({ banner: errorMessage(error) });
    } finally {
      if (get().activeId === id) set({ messagesLoading: false });
    }
  },

  closeConversation: () =>
    set({ activeId: null, editing: null, viewerAttachmentId: null }),

  startChat: async (peer) => {
    try {
      const conversation = await api.openConversation(peer.id);
      set((state) => mergeConversation(state, conversation));
      await get().openConversation(conversation.id);
    } catch (error) {
      set({ banner: errorMessage(error) });
    }
  },

  loadMore: async () => {
    const { activeId, messages } = get();
    if (!activeId || messages.length === 0) return;
    try {
      const oldest = messages[0];
      const older = await api.messages(activeId, oldest.createdAt);
      if (get().activeId !== activeId) return;
      set((state) => ({
        messages: [...older, ...state.messages],
        hasMore: older.length === PAGE_SIZE,
      }));
    } catch (error) {
      set({ banner: errorMessage(error) });
    }
  },

  send: async (text, files) => {
    const conversationId = get().activeId;
    if (!conversationId) return;
    const message = await withReadableError(() =>
      api.sendMessage(conversationId, text, files),
    );
    set((state) => mergeMessage(state, message));
  },

  startEdit: (message) => set({ editing: message }),
  cancelEdit: () => set({ editing: null }),

  saveEdit: async (message, text) => {
    const updated = await withReadableError(() =>
      api.editMessage(message.id, text),
    );
    set((state) => ({ ...mergeMessage(state, updated), editing: null }));
  },

  remove: async (message) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      await api.deleteMessage(message.id);
      get().onMessageDeleted({
        id: message.id,
        conversationId: message.conversationId,
      });
    } catch (error) {
      set({ banner: errorMessage(error) });
    }
  },

  markRead: async (conversationId) => {
    set((state) => ({
      conversations: state.conversations.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, unreadCount: 0 }
          : conversation,
      ),
    }));
    try {
      await api.markRead(conversationId);
    } catch {}
  },

  openViewer: (attachmentId) => set({ viewerAttachmentId: attachmentId }),
  closeViewer: () => set({ viewerAttachmentId: null }),
  setBanner: (banner) => set({ banner }),
  reset: () => set(initialData),
});
