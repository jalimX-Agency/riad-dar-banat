import { LoginForm } from "@/components/admin/LoginForm";

export default function LoginPage() {
  return (
    <main className="db-adm-login">
      <div className="db-adm-login-card">
        <p className="db-adm-logo">Dar <span>Banat</span></p>
        <p className="db-adm-sub">Administration</p>
        <LoginForm />
      </div>
    </main>
  );
}
