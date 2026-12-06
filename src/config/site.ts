/**
 * Site-wide configuration.
 *
 * Contact details and social links are read from environment variables. The confirmed email,
 * phone and office address below are used when their variable is not set; any other missing
 * value shows a clearly labelled "to be confirmed" placeholder and never a working link.
 * See README.md → Environment.
 */

const value = (v: string | undefined) => {
  const trimmed = v?.trim();
  return trimmed ? trimmed : undefined;
};

// WhatsApp: confirmed to be the same number as the phone (Dec 2026). Override with NEXT_PUBLIC_WHATSAPP_NUMBER.
const whatsappDigits = (
  value(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) ??
  value(process.env.NEXT_PUBLIC_CONTACT_PHONE) ??
  "+62 812 9232 2233"
).replace(/[^\d]/g, "");

export const siteConfig = {
  legalName: "PT. Horra Prime Group",
  name: "Horra Prime Group",
  // The old .env.example shipped www.example.com; treat that placeholder as unset.
  url: value(process.env.NEXT_PUBLIC_SITE_URL?.replace(/^.*example\.com.*$/, "")) ?? "https://horra-group.com",
  contact: {
    email: value(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ?? "admin@horra-group.com",
    phone: value(process.env.NEXT_PUBLIC_CONTACT_PHONE) ?? "+62 812 9232 2233",
    whatsapp: whatsappDigits && whatsappDigits.length >= 8 ? whatsappDigits : undefined,
    address: value(process.env.NEXT_PUBLIC_OFFICE_ADDRESS) ?? "Jl. Pesona Cinere Residence, Blok F No. 7",
    hours: value(process.env.NEXT_PUBLIC_OFFICE_HOURS),
  },
  social: [
    { label: "LinkedIn", href: value(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN) },
    { label: "Instagram", href: value(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM) },
    { label: "Facebook", href: value(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK) },
    { label: "YouTube", href: value(process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE) },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href)),
} as const;

export function whatsappHref(message?: string) {
  const n = siteConfig.contact.whatsapp;
  if (!n) return undefined;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
