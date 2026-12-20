import axios, { AxiosError } from "axios";
import type {
  AuthResponse,
  Conversation,
  DeletedMessage,
  Message,
  PublicUser,
  User,
} from "./types";

export const PAGE_SIZE = 50;
export const MAX_FILES = 10;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const PREVIEW_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
];

export const http = axios.create({ baseURL: "/api" });

export function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as
      { message?: string | string[] } | undefined;
    const msg = data?.message;
    if (Array.isArray(msg)) return msg[0];
    if (msg) return msg;
    if (!error.response) return "Server is not reachable";
  }
  return "Something went wrong";
}

const toApiPath = (url: string) => url.replace(/^\/api/, "");

export const api = {
  register: (data: { username: string; email: string; password: string }) =>
    http.post<AuthResponse>("/auth/register", data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    http.post<AuthResponse>("/auth/login", data).then((r) => r.data),
  me: () => http.get<User>("/users/me").then((r) => r.data),
  searchUsers: (search: string) =>
    http
      .get<PublicUser[]>("/users", { params: { search } })
      .then((r) => r.data),

  conversations: () =>
    http.get<Conversation[]>("/conversations").then((r) => r.data),
  openConversation: (userId: string) =>
    http.post<Conversation>("/conversations", { userId }).then((r) => r.data),

  markRead: (conversationId: string) =>
    http
      .post<void>(`/conversations/${conversationId}/read`)
      .then(() => undefined),

  messages: (conversationId: string, before?: string) =>
    http
      .get<Message[]>(`/conversations/${conversationId}/messages`, {
        params: { limit: PAGE_SIZE, ...(before ? { before } : {}) },
      })
      .then((r) => r.data),

  sendMessage: (conversationId: string, text: string, files: File[]) => {
    const form = new FormData();
    if (text) form.append("text", text);
    files.forEach((f) => form.append("files", f));
    return http
      .post<Message>(`/conversations/${conversationId}/messages`, form)
      .then((r) => r.data);
  },

  editMessage: (id: string, text: string) =>
    http.patch<Message>(`/messages/${id}`, { text }).then((r) => r.data),

  deleteMessage: (id: string) =>
    http.delete<DeletedMessage>(`/messages/${id}`).then((r) => r.data),

  attachment: (url: string) =>
    http
      .get<Blob>(toApiPath(url), { responseType: "blob" })
      .then((r) => r.data),
};

export async function downloadAttachment(
  url: string,
  filename: string,
): Promise<void> {
  const blob = await api.attachment(url);
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 0);
}
