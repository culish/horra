import { MessageCircle } from "lucide-react";
import { whatsappHref } from "@/config/site";
import { getT } from "@/i18n/server";

/** Floating WhatsApp shortcut, shown on every page once a WhatsApp number is configured. */
export async function WhatsAppButton() {
  const t = await getT();
  const href = whatsappHref(t.nav.contact.greeting);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-4 bottom-4 z-40 flex min-h-12 items-center gap-2 rounded-full bg-[#1F7A4D] px-4 text-[0.9375rem] font-semibold text-white shadow-[0_10px_30px_-10px_rgb(0_0_0/0.45)] transition-colors hover:bg-[#17633E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4D] sm:right-6 sm:bottom-6"
    >
      <MessageCircle aria-hidden className="size-5" strokeWidth={2} />
      <span className="sr-only sm:not-sr-only">{t.nav.contact.whatsapp}</span>
      <span className="sr-only"> {t.common.opensNewTab}</span>
    </a>
  );
}
