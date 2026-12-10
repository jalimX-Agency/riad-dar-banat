import Image from "next/image";
import { LoginForm } from "@/components/admin/LoginForm";
import { mediaUrl } from "@/lib/media";

export default function LoginPage() {
  return (
    <main className="db-adm-login">
      <section className="db-adm-login-brand" aria-hidden="true">
        <Image src={mediaUrl("brand/logo/svg/horizontal-gold.svg")} alt="" width={149} height={56} unoptimized priority className="db-adm-login-logo" />
        <div>
          <p className="db-adm-login-kicker">Riad Dar Banat · Marrakech</p>
          <p className="db-adm-login-line">Réservations, calendrier et contenu du site, au même endroit.</p>
        </div>
      </section>
      <section className="db-adm-login-panel">
        <div className="db-adm-login-card">
          <Image src={mediaUrl("brand/logo/svg/horizontal-green.svg")} alt="Dar Banat" width={149} height={56} unoptimized className="db-adm-login-logo--mobile" />
          <h1 className="db-adm-login-title">Connexion</h1>
          <p className="db-adm-login-sub">Espace réservé à l’équipe du riad.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
