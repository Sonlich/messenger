import type { PropsWithChildren } from "react";

export const ListHint = ({ children }: PropsWithChildren) => (
  <p className="px-3 py-2 text-sm text-slate-500">{children}</p>
);
