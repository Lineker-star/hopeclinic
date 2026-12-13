'use client';
import Image from '@/components/ui/SafeImage';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { useSection, Paragraphs } from './HomeContent';

interface PartnerRow {
  id?: string; name: string;
  logo_url?: string; logo?: string;
  website_url?: string; url?: string;
  is_active?: boolean; order_index?: number;
}

const SEED_PARTNERS: PartnerRow[] = [
  { name: 'ZTF Foundation',   logo: '/images/partners/ztf-foundation.webp', url: 'https://www.ztffoundation.org' },
  { name: 'ZTF University',   logo: '/images/partners/ztf-university.webp',    url: '' },
  { name: 'IFP-ZTF',         logo: '/images/partners/ifp-ztf.webp',               url: '' },
  { name: 'CMFI / CMCI',     logo: '/images/partners/cmci.webp',              url: '' },
  { name: 'Love Homes',      logo: '/images/partners/love-homes.webp',        url: '' },
  { name: 'Relief Services', logo: '/images/partners/relief-services.webp',   url: '' },
  { name: 'FESIDEV',         logo: '/images/partners/fesidev.webp',           url: '' },
  { name: 'Mercy Works',     logo: '/images/partners/mercy-works.webp',       url: 'https://www.mercyworks.site' },
];

export default function PartnersSection() {
  const sec = useSection('partners');
  const { data: rows } = useSupabaseData<PartnerRow>('partners', {
    filter: { is_active: true },
    orderBy: 'order_index',
    fallback: SEED_PARTNERS,
    realtimeTable: 'partners',
  });

  return (
    <section className="py-14 bg-white border-t border-brand-blue-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          {sec.has('eyebrow') && <span className="text-brand-ink font-semibold text-xs uppercase tracking-widest">{sec.t('eyebrow')}</span>}
          <h2 className="text-2xl font-bold text-brand-ink mt-1"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {sec.t('title')}
          </h2>
          {sec.has('text') && <div className="mt-3 max-w-2xl mx-auto space-y-2"><Paragraphs sec={sec} k="text" className="text-brand-body text-sm" /></div>}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          {rows.map((partner) => {
            const logoSrc = partner.logo_url ?? partner.logo ?? '';
            const linkUrl = partner.website_url || partner.url || '';
            const Wrapper = (linkUrl ? 'a' : 'div') as 'a';
            return (
              <Wrapper key={partner.id ?? partner.name} {...(linkUrl ? { href: linkUrl, target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group flex flex-col items-center gap-2 transition-all hover:-translate-y-1">
                {logoSrc && (
                  <div className={`relative w-20 h-14 sm:w-24 sm:h-16 transition-all duration-300 ${sec.on('color') ? '' : 'grayscale group-hover:grayscale-0 opacity-60 group-hover:opacity-100'}`}>
                    <Image src={logoSrc} alt={partner.name} fill className="object-contain" sizes="96px" />
                  </div>
                )}
                <span className="text-brand-muted text-xs group-hover:text-brand-ink transition-colors font-medium">
                  {partner.name}
                </span>
              </Wrapper>
            );
          })}
        </div>
      </div>
    </section>
  );
}
