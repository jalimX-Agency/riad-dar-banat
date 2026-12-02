import { LoginForm } from "@/components/admin/LoginForm";

export default function LoginPage() {
  return (
    <main className="wrap grid min-h-svh place-content-center">
      <h1 className="mb-8 text-display-m">Administration</h1>
      <LoginForm />
    </main>
  );
}
