'use client';
import type { ComponentType } from 'react';
import Link from 'next/link';
import { CheckCircle, Quote } from 'lucide-react';
import Image from '@/components/ui/SafeImage';
import CustomBlock from '@/components/home/CustomBlock';
import { Buttons, Paragraphs, SmartLink, bgUrl, useHome, useSection, type Sec } from '@/components/home/HomeContent';

const display = { fontFamily: 'Cormorant Garamond, serif' };
const wrap = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';

/** Centred label, title and main sentence of a section. */
function Head({ s, dark = false, className = 'mb-12' }: { s: Sec; dark?: boolean; className?: string }) {
  const label = s.has('kicker') ? 'kicker' : s.has('eyebrow') ? 'eyebrow' : '';
  if (!label && !s.has('title') && !s.has('text')) return null;
  return (
    <div className={`text-center ${className}`}>
      {label && <span className={dark ? 'brand-kicker' : 'brand-eyebrow'}>{s.t(label)}</span>}
      {s.has('title') && <h2 className={`text-3xl sm:text-4xl font-bold mt-2 ${dark ? 'text-white' : 'text-brand-ink gold-underline gold-underline-center'}`} style={display}>{s.t('title')}</h2>}
      {s.has('text') && <div className="max-w-3xl mx-auto mt-5 space-y-3"><Paragraphs sec={s} k="text" className="text-lg text-brand-blue-700 font-medium leading-relaxed" /></div>}
    </div>
  );
}

function Hero() {
  const s = useSection('about_hero');
  return (
    <div className="page-hero relative py-24 bg-cover bg-brand-blue-600" style={{ backgroundImage: bgUrl(s.s('image')), backgroundPosition: s.s('focus') }}>
      <div className="absolute inset-0 hero-overlay" />
      <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
        {s.has('kicker') && <span className="brand-kicker">{s.t('kicker')}</span>}
        <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3" style={display}>{s.t('title')}</h1>
        {s.has('text') && <p className="text-brand-blue-50 text-lg">{s.t('text')}</p>}
        <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50">
          <Link href="/" className="hover:text-brand-yellow-300 transition-colors">Home</Link>
          <span>/</span>
          <span className="font-bold text-white">About</span>
        </nav>
      </div>
    </div>
  );
}

function Story() {
  const s = useSection('about_story');
  return (
    <section className={`py-20 ${wrap}`}>
      <div className={`grid gap-12 items-center ${s.has('image') ? 'lg:grid-cols-2' : ''}`}>
        <div>
          {s.has('eyebrow') && <span className="brand-eyebrow">{s.t('eyebrow')}</span>}
          {s.has('title') && <h2 className="text-3xl sm:text-4xl font-bold text-brand-ink mt-2 mb-1 gold-underline" style={display}>{s.t('title')}</h2>}
          {s.has('tagline') && <p className="text-brand-blue-600 font-semibold italic text-base mt-4">{s.t('tagline')}</p>}
          <div className="mt-4 space-y-4"><Paragraphs sec={s} k="text" className="text-brand-body leading-relaxed" /></div>
          <div className="flex flex-wrap gap-3 mt-6">
            {s.list('values').filter(v => v.has('text')).map((v, i) => (
              <span key={i} className="flex items-center gap-1.5 bg-brand-blue-50 text-brand-blue-700 text-sm font-semibold px-3 py-1.5 rounded-full"><CheckCircle className="w-3.5 h-3.5" />{v.t('text')}</span>
            ))}
          </div>
        </div>
        {s.has('image') && (
          <div className="relative h-80 lg:h-[480px] rounded-2xl overflow-hidden shadow-2xl">
            <Image src={s.s('image')} alt={s.s('image_alt')} fill className="object-cover" style={{ objectPosition: s.s('focus') }} sizes="(max-width: 1024px) 100vw, 50vw" />
            {(s.has('card_title') || s.has('card_text')) && (
              <div className="absolute bottom-4 right-4 bg-white rounded-xl shadow-xl p-4 border-l-4 border-brand-blue-600">
                <p className="text-brand-blue-700 font-bold text-xl" style={display}>{s.t('card_title')}</p>
                <p className="text-brand-body text-xs">{s.t('card_text')}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function LeaderQuote() {
  const s = useSection('about_quote');
  return (
    <section className="py-14 pattern-blue text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <Quote className="w-12 h-12 text-brand-yellow-400 mx-auto mb-6" />
        <blockquote className="text-xl sm:text-2xl italic text-brand-blue-50 leading-relaxed mb-8 whitespace-pre-line" style={display}>&ldquo;{s.t('quote')}&rdquo;</blockquote>
        <div className="w-16 h-0.5 bg-brand-yellow-400 mx-auto mb-6" />
        <div className="flex items-center justify-center gap-4">
          {s.has('image') && <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-brand-yellow-400 shrink-0"><Image src={s.s('image')} alt={s.s('author')} fill className="object-cover" sizes="64px" /></div>}
          <div className="text-left">
            <p className="font-bold text-white text-lg" style={display}>{s.t('author')}</p>
            <p className="text-brand-blue-50 text-sm">{s.t('role')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const s = useSection('about_stats');
  return (
    <section className="py-16 brand-band text-white">
      <div className={wrap}>
        <Head s={s} dark className="mb-10" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 text-center">
          {s.list('items').map((x, i) => (
            <div key={i} className="bg-brand-blue-700/70 border border-white/25 rounded-xl p-5 hover:bg-white/10 transition-all">
              <div className="text-3xl sm:text-4xl font-bold text-brand-yellow-400 mb-1" style={display}>{x.t('value')}</div>
              <p className="text-brand-blue-50 text-xs leading-tight">{x.t('label')}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Vision() {
  const s = useSection('about_vision');
  return (
    <section className="py-20 bg-white">
      <div className={wrap}>
        <Head s={s} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {s.list('items').map((x, i) => (
            <div key={i} className="bg-brand-blue-50 rounded-xl p-6 text-center hover:shadow-md transition-all border-t-4 border-brand-blue-600">
              {x.has('emoji') && <div className="text-4xl mb-3">{x.s('emoji')}</div>}
              <h3 className="font-bold text-brand-ink mb-2 text-base" style={display}>{x.t('title')}</h3>
              <p className="text-brand-body text-sm leading-relaxed">{x.t('text')}</p>
            </div>
          ))}
        </div>
        {s.has('quote') && <div className="max-w-3xl mx-auto text-center bg-brand-blue-50 rounded-2xl p-8 border border-brand-blue-100"><p className="text-brand-blue-700 leading-relaxed italic whitespace-pre-line">&ldquo;{s.t('quote')}&rdquo;</p></div>}
      </div>
    </section>
  );
}

function Mission() {
  const s = useSection('about_mission');
  return (
    <section className="py-20 bg-surface-soft">
      <div className={wrap}>
        <Head s={s} />
        <div className="grid md:grid-cols-3 gap-8 mb-10">
          {s.list('items').map((x, i) => (
            <div key={i} className="bg-white rounded-xl p-7 shadow-sm hover:shadow-md transition-all border-b-4 border-brand-yellow-400">
              {x.has('emoji') && <div className="text-3xl mb-4">{x.s('emoji')}</div>}
              <h3 className="font-bold text-brand-ink text-xl mb-3" style={display}>{x.t('title')}</h3>
              <p className="text-brand-body text-sm leading-relaxed">{x.t('text')}</p>
            </div>
          ))}
        </div>
        {s.has('quote') && (
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-brand-body italic leading-relaxed whitespace-pre-line">&ldquo;{s.t('quote')}&rdquo;</p>
            {s.has('author') && <p className="text-brand-blue-700 font-semibold text-sm mt-3">{s.t('author')}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

const Stem = ({ className }: { className: string }) => <div className="flex justify-center mb-6"><div className={`w-0.5 bg-white/30 ${className}`} /></div>;
function Structure() {
  const s = useSection('about_structure');
  const subs = s.list('items');
  return (
    <section className="py-20 brand-band text-white">
      <div className={wrap}>
        <Head s={s} dark />
        <div className="max-w-4xl mx-auto">
          {s.has('root') && <>
            <div className="bg-brand-yellow-400 text-brand-ink rounded-xl p-5 text-center font-bold text-lg mb-6 shadow-lg">{s.t('root')}<br /><span className="font-medium text-sm text-brand-ink/80">{s.t('root_text')}</span></div>
            <Stem className="h-6" />
          </>}
          {s.has('parent') && <>
            <div className="bg-brand-blue-700/70 border border-white/30 rounded-xl p-5 text-center mb-6"><p className="font-bold text-lg text-brand-yellow-300">{s.t('parent')}</p><p className="text-brand-blue-50 text-sm mt-1">{s.t('parent_text')}</p></div>
            <Stem className="h-4" />
          </>}
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            {s.list('branches').map((x, i) => {
              const hi = x.on('highlight');
              return (
                <div key={i} className={`rounded-xl p-5 text-center border-2 transition-all ${hi ? 'bg-brand-yellow-400 border-brand-yellow-400 ring-4 ring-brand-yellow-400/30' : 'bg-brand-blue-700/70 border-white/30'}`}>
                  <p className={`font-bold text-base mb-2 ${hi ? 'text-brand-ink' : 'text-white'}`}>{x.t('title')}</p>
                  <p className={`text-xs leading-relaxed ${hi ? 'text-brand-ink' : 'text-brand-blue-50'}`}>{x.t('text')}</p>
                </div>
              );
            })}
          </div>
          {subs.length > 0 && (
            <div className="bg-brand-blue-700/70 border border-brand-yellow-400/60 rounded-xl p-6">
              {s.has('sub_title') && <p className="text-brand-yellow-300 font-bold text-center mb-4 text-sm uppercase tracking-wider">{s.t('sub_title')}</p>}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {subs.map((x, i) => (
                  <div key={i} className="bg-brand-blue-600 rounded-lg p-4 text-center">
                    {x.has('emoji') && <div className="text-2xl mb-2">{x.s('emoji')}</div>}
                    <p className="font-semibold text-sm text-white mb-1">{x.t('title')}</p>
                    <p className="text-brand-blue-50 text-xs leading-relaxed">{x.t('text')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function History() {
  const s = useSection('about_history');
  return (
    <section className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Head s={s} className="mb-14" />
        <div className="relative">
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-brand-blue-100" />
          <div className="space-y-8">
            {s.list('items').map((x, i) => {
              const key = x.on('key');
              return (
                <div key={i} className="relative pl-16">
                  <div className={`absolute left-3.5 top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${key ? 'bg-brand-blue-700 border-brand-blue-600 shadow-lg shadow-brand-blue-700/30' : 'bg-white border-brand-blue-100'}`}>{key && <div className="w-2 h-2 rounded-full bg-brand-yellow-400" />}</div>
                  <div className={`p-5 rounded-xl ${key ? 'bg-brand-blue-50 border border-brand-blue-600/20' : 'bg-surface-soft border border-brand-blue-100'}`}>
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`font-bold text-xl ${key ? 'text-brand-blue-700' : 'text-brand-blue-600'}`} style={display}>{x.t('value')}</span>
                      <h3 className="font-bold text-brand-ink text-sm">{x.t('title')}</h3>
                    </div>
                    <p className="text-brand-body text-sm leading-relaxed whitespace-pre-line">{x.t('text')}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Achievements() {
  const s = useSection('about_achievements');
  return (
    <section className="py-20 bg-brand-blue-50">
      <div className={wrap}>
        <Head s={s} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {s.list('items').map((x, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-brand hover:shadow-brand-lg hover:-translate-y-1 transition-all group">
              {x.has('emoji') && <div className="text-3xl mb-3">{x.s('emoji')}</div>}
              <h3 className="font-bold text-brand-blue-700 mb-2 text-sm group-hover:text-brand-blue-600 transition-colors" style={display}>{x.t('title')}</h3>
              <p className="text-brand-body text-xs leading-relaxed">{x.t('text')}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Partners() {
  const s = useSection('about_partners');
  return (
    <section className="py-16 bg-white">
      <div className={wrap}>
        {s.has('title') && <div className="text-center mb-10"><h2 className="text-3xl font-bold text-brand-ink" style={display}>{s.t('title')}</h2></div>}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 items-center">
          {s.list('logos').filter(x => x.has('image') || x.has('label')).map((x, i) => (
            <SmartLink key={i} href={x.s('href')} className="flex flex-col items-center gap-3 p-5 rounded-xl border border-brand-blue-100 hover:border-brand-blue-600 hover:shadow-md transition-all group">
              {x.has('image') && <span className="relative block w-16 h-16"><Image src={x.s('image')} alt={x.s('label')} fill className="object-contain" sizes="64px" /></span>}
              <span className="text-brand-body text-xs text-center font-medium group-hover:text-brand-blue-700 transition-colors">{x.t('label')}</span>
            </SmartLink>
          ))}
        </div>
      </div>
    </section>
  );
}

function Foundation() {
  const s = useSection('about_ztf');
  return (
    <section className="py-14 bg-surface-soft pattern-soft">
      <div className="max-w-3xl mx-auto px-4 text-center">
        {s.has('image') && <div className="relative w-20 h-20 mx-auto mb-4"><Image src={s.s('image')} alt={s.s('title')} fill className="object-contain" sizes="80px" /></div>}
        {s.has('title') && <h3 className="text-2xl font-bold text-brand-ink mb-3" style={display}>{s.t('title')}</h3>}
        <div className="space-y-3 mb-2"><Paragraphs sec={s} k="text" className="text-brand-body leading-relaxed text-sm" /></div>
        {s.has('note') && <p className="text-brand-muted text-xs mb-6">{s.t('note')}</p>}
        <Buttons sec={s} className="justify-center" size="px-6 py-3 rounded-lg text-sm" />
      </div>
    </section>
  );
}

const VIEW: Record<string, ComponentType> = {
  about_hero: Hero, about_story: Story, about_quote: LeaderQuote, about_stats: Stats, about_vision: Vision, about_mission: Mission,
  about_structure: Structure, about_history: History, about_achievements: Achievements, about_partners: Partners, about_ztf: Foundation,
};

/** The About page: its sections and added blocks, in the order chosen in Admin → About Page. */
export default function AboutSections() {
  const { content } = useHome();
  return <div className="bg-surface-soft">{content.layout.filter(l => l.on).map(({ id }) => {
    const View = VIEW[id];
    return <div key={id} data-home={id}>{View ? <View /> : <CustomBlock id={id} />}</div>;
  })}</div>;
}
