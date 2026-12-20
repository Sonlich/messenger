import { errorMessage } from "../../api/client";
import type { Conversation, Message } from "../../api/types";
import type { ChatData } from "./state";

const lastActivity = (conversation: Conversation) =>
  conversation.lastMessage?.createdAt ?? conversation.updatedAt;

export const sortByActivity = (conversations: Conversation[]) =>
  [...conversations].sort((a, b) =>
    lastActivity(b).localeCompare(lastActivity(a)),
  );

export const mergeMessage = (
  state: ChatData,
  message: Message,
): Partial<ChatData> => {
  if (message.conversationId !== state.activeId) return {};

  const alreadyShown = state.messages.some((item) => item.id === message.id);
  return {
    messages: alreadyShown
      ? state.messages.map((item) => (item.id === message.id ? message : item))
      : [...state.messages, message],
  };
};

export const mergeConversation = (
  state: ChatData,
  conversation: Conversation,
): Partial<ChatData> => {
  const alreadyListed = state.conversations.some(
    (item) => item.id === conversation.id,
  );
  if (alreadyListed) return {};
  return {
    conversations: sortByActivity([conversation, ...state.conversations]),
  };
};

export const withReadableError = async <T>(
  request: () => Promise<T>,
): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    throw new Error(errorMessage(error));
  }
};
