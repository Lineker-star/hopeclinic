'use client';
import { PRIVACY } from '@/lib/page-texts';
import { useHome } from '@/components/home/HomeContent';
import { Sections, display, useWords } from './PageParts';

function Policy() {
  const { fr } = useHome();
  const c = useWords('privacy_main', PRIVACY[fr ? 'fr' : 'en']);
  return (
    <div translate={fr ? 'no' : undefined} className={fr ? 'notranslate' : undefined}>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h1 className="text-3xl sm:text-4xl font-bold text-brand-ink" style={display}>{c.title}</h1>
        <p className="mt-2 text-sm text-brand-muted">{c.updated}: {c.date}</p>
        <p className="mt-6 text-brand-body leading-relaxed">{c.intro}</p>
        {c.sections.map(([h, ps], i) => (
          <section key={i} className="mt-8">
            <h2 className="text-lg font-bold text-brand-ink">{h}</h2>
            <ul className="mt-3 space-y-2.5 list-disc pl-5 text-brand-body leading-relaxed">
              {ps.map((p, j) => <li key={j}>{p}</li>)}
            </ul>
          </section>
        ))}
      </article>
    </div>
  );
}

export default function PrivacySections() {
  return <Sections view={{ privacy_main: Policy }} />;
}
