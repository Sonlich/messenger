import type { PropsWithChildren } from "react";

export const ErrorBanner = ({ children }: PropsWithChildren) => (
  <p
    role="alert"
    className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700"
  >
    {children}
  </p>
);
