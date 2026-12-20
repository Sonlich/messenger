export interface PublicUser {
  id: string;
  username: string;
}

export interface User extends PublicUser {
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Attachment {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  attachments: Attachment[];
  createdAt: string;
  editedAt: string | null;
}

export interface Conversation {
  id: string;
  peer: PublicUser;
  lastMessage: Message | null;
  unreadCount: number;
  updatedAt: string;
}

export interface DeletedMessage {
  id: string;
  conversationId: string;
}
