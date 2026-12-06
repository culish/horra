import Link from "@/components/ui/Link";
import { ArrowRight } from "lucide-react";
import { Container, ButtonLink } from "@/components/ui/primitives";
import { HeroBackground } from "@/components/sections/sections";
import { getDivisions } from "@/content/divisions";
import { getT } from "@/i18n/server";

export async function HeroSection() {
  const t = await getT();
  const divisions = getDivisions(t);
  return (
    <section aria-labelledby="hero-title" data-surface="dark" className="relative overflow-hidden bg-navy text-ivory">
      <HeroBackground image="home" />
      <Container className="relative pt-14 sm:pt-20 lg:pt-24">
        <p className="text-[0.9375rem] font-medium text-gold">{t.hero.company}</p>
        <h1 id="hero-title" className="mt-5 max-w-[46rem] text-display font-semibold text-balance">
          {t.hero.title}
        </h1>

        <p className="mt-7 max-w-[30rem] text-lead text-mist lg:mt-8">{t.hero.lead}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="#divisions" variant="accent">
            {t.common.exploreOurServices}
          </ButtonLink>
          <ButtonLink href="/contact" variant="outline-light">
            {t.common.contactOurTeam}
          </ButtonLink>
        </div>
      </Container>

      <div className="relative mt-14 border-t border-ivory/12 bg-black/45 backdrop-blur-sm lg:mt-24">
        <Container>
          <ul className="grid divide-y divide-ivory/12 md:grid-cols-3 md:divide-x md:divide-y-0">
            {divisions.map((d) => (
              <li key={d.key} className="md:px-8 md:first:pl-0 md:last:pr-0">
                <Link href={d.href} className="group flex h-full items-start justify-between gap-6 py-6 md:py-8">
                  <span>
                    <span className="block font-semibold text-ivory">{d.name}</span>
                    <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-mist">
                      {d.services
                        .slice(0, 2)
                        .map((s) => s.label)
                        .join(", ")}
                      {d.services.length > 2 ? t.common.andMore : ""}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="mt-1 size-5 shrink-0 text-gold transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </section>
  );
}
