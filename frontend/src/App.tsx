import { type PropsWithChildren, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import RegisterPage from "./pages/auth/RegisterPage";
import LoginPage from "./pages/auth/LoginPage";
import ChatPage from "./pages/chat/ChatPage";
import { useAuthStore } from "./stores/authStore";

const Splash = () => (
  <div className="flex h-dvh items-center justify-center bg-slate-100 text-sm text-slate-500">
    Loading...
  </div>
);

const useAuthGate = () => {
  const user = useAuthStore((s) => s.user);
  const ready = useAuthStore((s) => s.status === "ready");
  return { user, ready };
};

const GuestOnly = ({ children }: PropsWithChildren) => {
  const { user, ready } = useAuthGate();
  if (!ready) return <Splash />;
  return user ? <Navigate to="/" replace /> : children;
};

const Protected = ({ children }: PropsWithChildren) => {
  const { user, ready } = useAuthGate();
  if (!ready) return <Splash />;
  return user ? children : <Navigate to="/login" replace />;
};

const App = () => {
  const loadMe = useAuthStore((s) => s.loadMe);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Protected>
              <ChatPage />
            </Protected>
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
