import type { ReactNode } from "react";
import { Container, ButtonLink } from "@/components/ui/primitives";
import { Breadcrumbs, type Crumb } from "@/components/ui/notices";
import Image from "next/image";
import { KawungPattern } from "@/components/art/KawungPattern";
import type { DivisionKey } from "@/content/divisions";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

/* ------------------------------------------------------------------ PageHero (inner pages) */

// Unsplash License photos (free for commercial use). The ?w=2400&q=70 query must match next.config remotePatterns.
const heroImages = {
  home: "photo-1724258391590-6cfdc2d783b4", // Raja Ampat islands, SnapSaga
  city: "photo-1750611395240-41fcfe673a83", // Jakarta skyline, Iqro Rinaldi
  consulting: "photo-1758518731457-5ef826b75b3b", // business meeting, Vitaly Gariev
  setup: "photo-1758518731462-d091b0b4ed0d", // contract signing, Vitaly Gariev
  visa: "photo-1581553673739-c4906b5d0de8", // stamped passport, Henry Thong
  trading: "photo-1494412552100-42e4e7a74ec6", // colourful container yard, CHUTTERSNAP
  coal: "photo-1523848309072-c199db53f137", // coal mine, South Kalimantan, Dominik Vanyi
  travel: "photo-1555400038-63f5ba517a47", // Tegallalang rice terraces, Bali, Niklas Weiss
};
export type HeroImage = keyof typeof heroImages;

/** Full-bleed photo with a dark fade behind the text only, so the colours stay visible */
export function HeroBackground({ image }: { image: HeroImage }) {
  return (
    <>
      <Image
        src={`https://images.unsplash.com/${heroImages[image]}?w=2400&q=70`}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-black/50 md:bg-transparent md:bg-gradient-to-r md:from-black/75 md:via-black/35 md:to-transparent"
      />
    </>
  );
}

export function PageHero({
  crumbs,
  title,
  lead,
  division,
  image = division ?? "city",
  label,
  logo,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  lead: ReactNode;
  division?: DivisionKey;
  /** Background photo; defaults to the division's, else the Jakarta skyline */
  image?: HeroImage;
  /** Short context line above the title, e.g. the division a page belongs to */
  label?: string;
  /** Division logo shown above the title */
  logo?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="page-title" data-surface="dark" className="relative overflow-hidden bg-navy text-ivory">
      <HeroBackground image={image} />
      <Container className="relative pt-10 pb-16 md:pt-14 md:pb-24">
        <Breadcrumbs items={crumbs} />
        <div className="mt-10 max-w-[46rem] md:mt-16">
          {logo && <div className="mb-8 inline-block rounded-[6px] bg-ivory px-4 py-3">{logo}</div>}
          {label && <p className="mb-4 text-[0.9375rem] font-semibold text-gold">{label}</p>}
          <h1 id="page-title" className="text-display font-semibold text-balance">
            {title}
          </h1>
          <div className="mt-6 max-w-[40rem] text-lead text-mist">{lead}</div>
          {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ ProcessSteps */

export async function ProcessSteps({
  steps,
  note,
  layout = "row",
  tone = "light",
  className,
}: {
  steps: { title: string; text: string }[];
  note?: ReactNode;
  layout?: "row" | "column";
  tone?: "light" | "dark";
  className?: string;
}) {
  const t = await getT();
  const dark = tone === "dark";
  const row = layout === "row";
  return (
    <div className={className}>
      <ol className={cn("grid gap-x-8", row ? "gap-y-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-y-0" : "gap-y-0")}>
        {steps.map((step, i) => (
          <li key={step.title} className={cn("relative", row ? "lg:pt-0" : "flex gap-5 pb-8 last:pb-0")}>
            {/* connector line */}
            {row
              ? i < steps.length - 1 && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-[18px] right-0 left-12 hidden h-px lg:block",
                      dark ? "bg-ivory/20" : "bg-navy/15",
                    )}
                  />
                )
              : i < steps.length - 1 && (
                  <span
                    aria-hidden
                    className={cn("absolute top-10 bottom-0 left-[18px] w-px", dark ? "bg-ivory/20" : "bg-navy/15")}
                  />
                )}
            <span
              aria-hidden
              className={cn(
                "relative flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums",
                dark ? "border-gold/70 text-gold" : "border-navy/30 bg-ivory text-navy",
              )}
            >
              {i + 1}
            </span>
            <div className={row ? "mt-5" : "pt-1.5"}>
              <h3 className={cn("font-semibold tracking-[-0.01em]", dark ? "text-ivory" : "text-navy")}>
                <span className="sr-only">{`${t.common.step} ${i + 1}: `}</span>
                {step.title}
              </h3>
              <p className={cn("mt-2 text-[0.9375rem] leading-relaxed", dark ? "text-mist" : "text-ink-soft")}>
                {step.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {note && (
        <p className={cn("mt-10 max-w-[44rem] text-sm leading-relaxed", dark ? "text-mist" : "text-stone")}>{note}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ CTASection */

export function CTASection({
  title,
  text,
  primary,
  secondary,
}: {
  title: string;
  text?: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
}) {
  return (
    <section aria-labelledby="cta-title" data-surface="dark" className="relative overflow-hidden bg-navy text-ivory">
      <KawungPattern
        className="absolute inset-y-0 right-0 w-full [mask-image:linear-gradient(to_left,black_15%,transparent_75%)] md:w-2/3"
        opacity={0.12}
      />
      <Container className="relative py-20 md:py-28">
        <div className="max-w-[44rem]">
          <h2 id="cta-title" className="text-headline font-semibold text-balance">
            {title}
          </h2>
          {text && <p className="mt-5 text-lead text-mist">{text}</p>}
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href={primary.href} variant="accent">
              {primary.label}
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} variant="outline-light">
                {secondary.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
