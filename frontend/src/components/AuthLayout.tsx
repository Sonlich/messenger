import type { PropsWithChildren, ReactNode } from "react";
import { MessageIcon } from "./icons";

type AuthLayoutProps = PropsWithChildren<{
  title: string;
  footer: ReactNode;
}>;

export const AuthLayout = ({ title, footer, children }: AuthLayoutProps) => (
  <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
    <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl bg-white px-8 py-10 shadow-lg">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
          <MessageIcon className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      </div>
      {children}
      <p className="text-center text-sm text-slate-600">{footer}</p>
    </div>
  </main>
);
