import type { StoreApi } from "zustand";
import type {
  Conversation,
  DeletedMessage,
  Message,
  PublicUser,
} from "../../api/types";

export interface ChatData {
  conversations: Conversation[];
  listLoading: boolean;
  activeId: string | null;
  messages: Message[];
  messagesLoading: boolean;
  hasMore: boolean;
  editing: Message | null;
  viewerAttachmentId: string | null;
  banner: string | null;
}

export interface UserActions {
  loadConversations: () => Promise<void>;
  openConversation: (id: string) => Promise<void>;
  closeConversation: () => void;
  startChat: (peer: PublicUser) => Promise<void>;
  loadMore: () => Promise<void>;
  send: (text: string, files: File[]) => Promise<void>;
  startEdit: (message: Message) => void;
  cancelEdit: () => void;
  saveEdit: (message: Message, text: string) => Promise<void>;
  remove: (message: Message) => Promise<void>;
  openViewer: (attachmentId: string) => void;
  closeViewer: () => void;
  markRead: (conversationId: string) => Promise<void>;
  setBanner: (text: string | null) => void;
  reset: () => void;
}

export interface SocketHandlers {
  onMessageNew: (message: Message, mine: boolean) => void;
  onMessageUpdated: (message: Message) => void;
  onMessageDeleted: (deleted: DeletedMessage) => void;
  onConversationNew: (conversation: Conversation) => void;
  onConversationUpdated: (conversation: Conversation) => void;
}

export type ChatStore = ChatData & UserActions & SocketHandlers;
export type SetChat = StoreApi<ChatStore>["setState"];
export type GetChat = StoreApi<ChatStore>["getState"];

export const initialData: ChatData = {
  conversations: [],
  listLoading: true,
  activeId: null,
  messages: [],
  messagesLoading: false,
  hasMore: false,
  editing: null,
  viewerAttachmentId: null,
  banner: null,
};
