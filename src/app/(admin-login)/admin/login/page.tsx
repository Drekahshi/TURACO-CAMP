import { LoginForm } from "@/components/admin/login-form";

export const metadata = { title: "Admin Login" };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--mist)] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--line)] bg-white p-8 shadow-sm">
        <div className="mb-7 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand)] text-white text-xl font-bold mb-4">
            A
          </span>
          <h1 className="font-display text-2xl font-semibold text-[var(--ink)]">Admin Portal</h1>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Enter your admin password to continue.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
