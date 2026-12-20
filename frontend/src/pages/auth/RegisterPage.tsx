import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../../api/client";
import { useAuthStore } from "../../stores/authStore";
import { AuthLayout } from "../../components/AuthLayout";
import { Button, ErrorBanner, TextField } from "../../components/ui";

type RegisterForm = {
  username: string;
  email: string;
  password: string;
  confirm: string;
};

const emptyForm: RegisterForm = {
  username: "",
  email: "",
  password: "",
  confirm: "",
};

const RegisterPage = () => {
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange =
    (field: keyof RegisterForm) => (e: ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [field]: e.target.value }));

  const passwordsMismatch =
    form.confirm.length > 0 && form.confirm !== form.password;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8)
      return setError("Password must be at least 8 characters");
    if (form.password !== form.confirm)
      return setError("Passwords do not match");
    setLoading(true);
    try {
      await register(form.username.trim(), form.email.trim(), form.password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-indigo-700 hover:text-indigo-900"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <TextField
          id="username"
          label="Username"
          autoComplete="username"
          placeholder="CoolNickname"
          hint="3–20 characters: letters, numbers and _"
          value={form.username}
          onChange={handleChange("username")}
          required
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="some@example.com"
          value={form.email}
          onChange={handleChange("email")}
          required
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          hint="At least 8 characters"
          value={form.password}
          onChange={handleChange("password")}
          required
        />
        <TextField
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.confirm}
          onChange={handleChange("confirm")}
          error={passwordsMismatch ? "Passwords do not match" : undefined}
          required
        />
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <Button type="submit" loading={loading}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
