import { create } from "zustand";
import { createSocketHandlers } from "./chat/socketHandlers";
import { initialData, type ChatStore } from "./chat/state";
import { createUserActions } from "./chat/userActions";

export const useChatStore = create<ChatStore>()((set, get) => ({
  ...initialData,
  ...createUserActions(set, get),
  ...createSocketHandlers(set, get),
}));
