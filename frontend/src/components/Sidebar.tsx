import { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { api, errorMessage } from "../api/client";
import type { PublicUser } from "../api/types";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { SearchIcon } from "./icons";
import { UserSearchResults } from "./UserSearchResults.tsx";
import { ListHint } from "./ListHint.tsx";
import { ConversationRow } from "./ConversationRow.tsx";
import { fieldFocus } from "./ui";
import cn from "classnames";

const MIN_SEARCH_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 250;

type SidebarProps = {
  className?: string;
};

export const Sidebar = ({ className = "" }: SidebarProps) => {
  const me = useAuthStore((s) => s.user!);
  const logout = useAuthStore((s) => s.logout);
  const { conversations, activeId, loading, openConversation, startChat } =
    useChatStore(
      useShallow((s) => ({
        conversations: s.conversations,
        activeId: s.activeId,
        loading: s.listLoading,
        openConversation: s.openConversation,
        startChat: s.startChat,
      })),
    );

  const [query, setQuery] = useState("");
  const [foundUsers, setFoundUsers] = useState<PublicUser[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const searchText = query.trim();
  const isSearching = searchText.length > 0;
  const canSearch = searchText.length >= MIN_SEARCH_LENGTH;

  useEffect(() => {
    if (!canSearch) return;

    const timer = setTimeout(() => {
      api
        .searchUsers(searchText)
        .then((users) => {
          setFoundUsers(users);
          setSearchError(null);
        })
        .catch((error) => setSearchError(errorMessage(error)));
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchText, canSearch]);

  const handleUserPick = (user: PublicUser) => {
    setQuery("");
    setFoundUsers([]);
    void startChat(user);
  };

  return (
    <aside
      className={cn(
        "flex h-full min-w-0 flex-col border-r border-slate-200 bg-white",
        className,
      )}
    >
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900">Chats</h1>
          <p className="truncate text-xs text-slate-500">
            Signed in as {me.username}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          Log out
        </button>
      </div>

      <div className="px-4 pb-3">
        <label htmlFor="user-search" className="sr-only">
          Search users
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="user-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by username or email…"
            className={cn(
              "h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm",
              fieldFocus,
            )}
          />
        </div>
      </div>

      <nav
        className="flex-1 overflow-y-auto px-2 pb-2"
        aria-label={isSearching ? "Search results" : "Conversations"}
      >
        {isSearching ? (
          <UserSearchResults
            users={foundUsers}
            error={searchError}
            minLength={MIN_SEARCH_LENGTH}
            canSearch={canSearch}
            onPick={handleUserPick}
          />
        ) : (
          <>
            {loading && <ListHint>Loading…</ListHint>}
            {!loading && conversations.length === 0 && (
              <ListHint>
                No chats yet. Find someone with the search above.
              </ListHint>
            )}
            {conversations.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
                myId={me.id}
                active={conversation.id === activeId}
                onOpen={(id) => void openConversation(id)}
              />
            ))}
          </>
        )}
      </nav>
    </aside>
  );
};
