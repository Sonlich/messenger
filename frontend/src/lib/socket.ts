import { io } from "socket.io-client";
import { useChatStore } from "../stores/chatStore";
import type { Message } from "../api/types";

export function connectChatSocket(token: string, myId: string): () => void {
  const socket = io({ auth: { token }, transports: ["websocket", "polling"] });
  const chat = useChatStore.getState();

  socket.on("message:new", (message: Message) =>
    chat.onMessageNew(message, message.senderId === myId),
  );
  socket.on("message:updated", chat.onMessageUpdated);
  socket.on("message:deleted", chat.onMessageDeleted);
  socket.on("conversation:new", chat.onConversationNew);
  socket.on("conversation:updated", chat.onConversationUpdated);
  socket.on("connect_error", () =>
    chat.setBanner("Connection lost. Reconnecting…"),
  );
  socket.on("connect", () => chat.setBanner(null));

  return () => {
    socket.disconnect();
  };
}
