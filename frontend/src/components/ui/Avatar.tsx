import { avatarColor } from "../../lib/format";
import cn from "classnames";

type AvatarSize = "sm" | "md";

type AvatarProps = {
  id: string;
  name: string;
  size?: AvatarSize;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-10 w-10 text-[15px]",
  md: "h-11 w-11 text-base",
};

export const Avatar = ({ id, name, size = "md" }: AvatarProps) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex flex-none items-center justify-center rounded-full font-semibold text-white",
      sizeClasses[size],
      avatarColor(id),
    )}
  >
    {name.charAt(0).toUpperCase()}
  </span>
);
