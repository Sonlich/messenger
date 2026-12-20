import { useEffect, type RefObject } from "react";

const MAX_TEXTAREA_HEIGHT = 160;

export const useAutoResize = (
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string,
) => {
  useEffect(() => {
    const textarea = ref.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [ref, value]);
};
