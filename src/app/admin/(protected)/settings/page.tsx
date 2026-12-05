import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireUser } from "@/lib/admin/guard";
import { getSettings } from "@/lib/settings";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireUser();
  const [{ saved }, settings] = await Promise.all([searchParams, getSettings()]);
  return (
    <>
      <h1 className="text-display-m">Réglages du site</h1>
      <p className="mt-3 max-w-[68ch]">
        Tout le contenu du site se règle ici : vidéo hero, acompte, horaires, contact, services et règles de la maison.
        Les changements sont visibles sur le site dès l’enregistrement.
      </p>
      {saved && <p className="mt-4 font-semibold text-accent-text">Réglages enregistrés.</p>}
      <div className="mt-8">
        <SettingsForm settings={settings} />
      </div>
    </>
  );
}
