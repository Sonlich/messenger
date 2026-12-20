import type { PublicUser } from "../api/types";
import { ListHint } from "./ListHint";
import { Avatar } from "./ui";

type UserSearchResultsProps = {
  users: PublicUser[];
  error: string | null;
  minLength: number;
  canSearch: boolean;
  onPick: (user: PublicUser) => void;
};

export const UserSearchResults = ({
  users,
  error,
  minLength,
  canSearch,
  onPick,
}: UserSearchResultsProps) => {
  if (!canSearch) {
    return <ListHint>Type at least {minLength} characters</ListHint>;
  }
  if (error) {
    return <p className="px-3 py-2 text-sm text-red-700">{error}</p>;
  }
  if (users.length === 0) {
    return <ListHint>No users found</ListHint>;
  }

  return (
    <>
      {users.map((user) => (
        <button
          key={user.id}
          type="button"
          onClick={() => onPick(user)}
          className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-slate-50"
        >
          <Avatar id={user.id} name={user.username} />
          <span className="truncate text-[15px] font-semibold text-slate-900">
            {user.username}
          </span>
        </button>
      ))}
    </>
  );
};
