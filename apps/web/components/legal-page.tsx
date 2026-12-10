import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";

export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav />
      <main>
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 lg:py-20">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Legal
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">{title}</h1>
            <p className="mt-3 text-[11px] text-white/35">Last updated {updated}</p>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/55">{intro}</p>
          </div>
        </section>
        <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 lg:py-14">
          <div className="space-y-7 rounded-2xl border border-base-300 bg-base-100 p-6 sm:p-9 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_h3]:text-sm [&_h3]:font-semibold [&_li]:text-[12px] [&_li]:leading-6 [&_li]:text-base-content/60 [&_p]:text-[12px] [&_p]:leading-6 [&_p]:text-base-content/60 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {children}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
