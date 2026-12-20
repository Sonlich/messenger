import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "../api/client";
import type { AuthResponse, User } from "../api/types";
import { useChatStore } from "./chatStore";

type Status = "idle" | "loading" | "ready";

interface AuthState {
  token: string | null;
  user: User | null;
  status: Status;
  loadMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      const accept = (res: AuthResponse): void => {
        set({ token: res.accessToken, user: res.user, status: "ready" });
      };

      return {
        token: null,
        user: null,
        status: "idle",

        loadMe: async () => {
          if (!get().token) {
            set({ status: "ready" });
            return;
          }
          set({ status: "loading" });
          try {
            set({ user: await api.me(), status: "ready" });
          } catch {
            get().logout();
          }
        },

        login: async (email, password) =>
          accept(await api.login({ email, password })),

        register: async (username, email, password) =>
          accept(await api.register({ username, email, password })),

        logout: () => {
          set({ token: null, user: null, status: "ready" });
          useChatStore.getState().reset();
        },
      };
    },
    {
      name: "messenger.auth",
      partialize: (s) => ({ token: s.token }),
    },
  ),
);
