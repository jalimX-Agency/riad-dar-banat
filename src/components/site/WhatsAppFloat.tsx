import { getSettings } from "@/lib/settings";

const TEXT: Record<string, string> = {
  fr: "Bonjour Riad Dar Banat, je voudrais des informations sur un séjour.",
  en: "Hello Riad Dar Banat, I would like information about a stay.",
  es: "Hola Riad Dar Banat, quisiera información sobre una estancia.",
};

/** Floating WhatsApp button — number comes from admin settings (WhatsApp field, else first phone). */
export async function WhatsAppFloat({ locale }: { locale: string }) {
  const settings = await getSettings();
  const raw = settings.whatsapp || settings.phone;
  const num = raw.replace(/[^0-9]/g, "");
  if (!num) return null;
  const text = encodeURIComponent(TEXT[locale] ?? TEXT.fr);
  return (
    <a className="db-wa-float" href={`https://wa.me/${num}?text=${text}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.5L3 29l6.7-1.7c1.9 1 4 1.6 6.3 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-4.2 1.1 1.1-4.1-.3-.4C5.5 20 5 18 5 16 5 9.9 9.9 5 16 5s11 4.9 11 11-4.9 10.7-11 10.7zm6-8c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2-.2.3-.8 1.1-1 1.3-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6L12.2 11c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-1 .5-.3.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.2 2.6 4 6.3 5.6.9.4 1.6.6 2.1.8.9.3 1.7.2 2.3.1.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.1-.3-.2-.6-.4z"/></svg>
    </a>
  );
}
