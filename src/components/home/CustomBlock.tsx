'use client';
import { useState } from 'react';
import Image from '@/components/ui/SafeImage';
import { ChevronDown, Play } from 'lucide-react';
import { videoEmbed } from '@/lib/home-content';
import { useSection, Buttons, Heading, Paragraphs, SmartLink, ICON_MAP, bgUrl, type Sec } from './HomeContent';

const THEME: Record<string, string> = {
  white: 'bg-white', soft: 'bg-surface-soft', sky: 'bg-brand-blue-50', wash: 'brand-wash', blue: 'brand-band text-white', yellow: 'bg-brand-yellow-400',
};
const COLS = ['', 'max-w-3xl mx-auto', 'sm:grid-cols-2', 'sm:grid-cols-2 lg:grid-cols-3', 'sm:grid-cols-2 lg:grid-cols-4'];
const display = { fontFamily: 'Cormorant Garamond, serif' };

/** A block added in Admin → Homepage, in one of seven layouts. */
export default function CustomBlock({ id }: { id: string }) {
  const b = useSection(id);
  const kind = b.s('kind');
  const dark = b.s('theme') === 'blue' || kind === 'banner';
  const btn = dark ? 'dark' as const : 'light' as const;

  if (kind === 'banner') {
    return (
      <section className="relative py-20 bg-cover text-white overflow-hidden bg-brand-blue-600" style={{ backgroundImage: bgUrl(b.s('image')), backgroundPosition: b.s('focus') }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6"><Heading sec={b} dark className="mb-8" /><Buttons sec={b} on="dark" className="justify-center" /></div>
      </section>
    );
  }

  return (
    <section className={`py-16 sm:py-20 overflow-x-clip ${THEME[b.s('theme')] ?? THEME.white}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {kind === 'split' ? <Split b={b} dark={dark} /> : (
          <>
            <Heading sec={b} dark={dark} className={kind === 'text' ? '' : 'mb-10'} />
            {kind === 'cards' && <Cards b={b} />}
            {kind === 'gallery' && <Gallery b={b} />}
            {kind === 'video' && <Video b={b} />}
            {kind === 'faq' && <Faq b={b} />}
            <Buttons sec={b} on={btn} className="justify-center mt-8" />
          </>
        )}
      </div>
    </section>
  );
}

function Split({ b, dark }: { b: Sec; dark: boolean }) {
  return (
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
      {b.has('image') && (
        <div className={`relative h-[300px] sm:h-[420px] rounded-2xl overflow-hidden shadow-brand-lg ${b.s('side') === 'right' ? 'lg:order-2' : ''}`}>
          <Image src={b.s('image')} alt={b.s('image_alt')} fill className="object-cover" style={{ objectPosition: b.s('focus') }} sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
      )}
      <div>
        {b.has('eyebrow') && <span className={dark ? 'brand-kicker' : 'brand-eyebrow'}>{b.t('eyebrow')}</span>}
        {b.has('title') && <h2 className={`text-3xl sm:text-4xl font-bold mt-2 gold-underline ${dark ? 'text-white' : 'text-brand-ink'}`} style={display}>{b.t('title')}</h2>}
        <div className="mt-5 space-y-4"><Paragraphs sec={b} k="text" className={`leading-relaxed ${dark ? 'text-brand-blue-50' : 'text-brand-body'}`} /></div>
        <Buttons sec={b} on={dark ? 'dark' : 'light'} className="mt-8" />
      </div>
    </div>
  );
}

const items = (b: Sec) => b.list('items').filter(x => ['image', 'title', 'text'].some(x.has));

function Cards({ b }: { b: Sec }) {
  return (
    <div className={`grid gap-6 ${COLS[b.n('columns')] ?? COLS[3]}`}>
      {items(b).map((x, i) => {
        const Icon = ICON_MAP[x.s('icon') as keyof typeof ICON_MAP];
        return (
          <SmartLink key={i} href={x.s('href')} className={`block bg-white rounded-2xl overflow-hidden shadow-brand border border-brand-blue-100 ${x.has('href') ? 'hover:shadow-brand-lg hover:-translate-y-1 transition-all' : ''}`}>
            {x.has('image') && <span className="relative block h-48"><Image src={x.s('image')} alt={x.s('title')} fill className="object-cover" sizes="(max-width: 640px) 100vw, 33vw" /></span>}
            <span className="block p-5">
              {!x.has('image') && Icon && <span className="w-11 h-11 rounded-full bg-brand-rose-100 flex items-center justify-center mb-3"><Icon className="w-5 h-5 text-brand-blue-700" /></span>}
              {x.has('title') && <span className="block font-bold text-brand-ink text-lg" style={display}>{x.t('title')}</span>}
              {x.has('text') && <span className="block mt-1.5 text-brand-body text-sm leading-relaxed whitespace-pre-line">{x.t('text')}</span>}
            </span>
          </SmartLink>
        );
      })}
    </div>
  );
}

function Gallery({ b }: { b: Sec }) {
  return (
    <div className={`grid gap-4 grid-cols-2 ${COLS[b.n('columns')] ?? COLS[3]}`}>
      {items(b).filter(x => x.has('image')).map((x, i) => (
        <SmartLink key={i} href={x.s('href')} className="group relative block aspect-[4/3] rounded-2xl overflow-hidden shadow-brand bg-brand-blue-50">
          <Image src={x.s('image')} alt={x.s('title')} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 50vw, 33vw" />
          {x.has('title') && <span className="absolute inset-x-0 bottom-0 bg-brand-ink/75 text-white text-sm font-semibold px-3 py-2">{x.t('title')}</span>}
        </SmartLink>
      ))}
    </div>
  );
}

function Video({ b }: { b: Sec }) {
  const [play, setPlay] = useState(false);
  const v = videoEmbed(b.s('video'));
  if (!v) return null;
  return (
    <div className="relative max-w-4xl mx-auto aspect-video rounded-2xl overflow-hidden shadow-brand-lg bg-brand-ink">
      {v.kind === 'file' ? <video src={v.src} controls preload="metadata" className="w-full h-full" />
        : play ? <iframe src={`${v.src}?autoplay=1`} title={b.s('title') || 'Video'} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="w-full h-full border-0" />
          // Nothing is loaded from the video site before the visitor asks for it (saves mobile data)
          : <button type="button" onClick={() => setPlay(true)} aria-label={`Play ${b.s('title') || 'video'}`} className="brand-band w-full h-full flex items-center justify-center"><span className="w-20 h-20 rounded-full bg-brand-yellow-400 text-brand-ink flex items-center justify-center shadow-lg hover:scale-105 transition-transform"><Play className="w-8 h-8 ml-1 fill-current" /></span></button>}
    </div>
  );
}

function Faq({ b }: { b: Sec }) {
  return (
    <div className="max-w-3xl mx-auto space-y-3">
      {items(b).map((x, i) => (
        <details key={i} className="group bg-white text-brand-ink rounded-xl border border-brand-blue-100 shadow-sm">
          <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-5 py-4 font-bold">{x.t('title')} <ChevronDown className="w-5 h-5 shrink-0 text-brand-blue-600 transition-transform group-open:rotate-180" /></summary>
          <div className="px-5 pb-5 space-y-3"><Paragraphs sec={x} k="text" className="text-brand-body leading-relaxed" /></div>
        </details>
      ))}
    </div>
  );
}
