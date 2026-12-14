'use client';
import type { ComponentType } from 'react';
import { Phone, Mail, MapPin, Clock, MessageCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import ContactMapWrapper from '@/components/map/ContactMapWrapper';
import ContactForm from '@/components/contact/ContactForm';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref, type SiteInfo } from '@/lib/site-settings';
import { SmartLink, useSection } from '@/components/home/HomeContent';
import { Banner, Sections, display, wrap } from './PageParts';

const mapsLink = (i: SiteInfo) => `https://www.google.com/maps/search/?api=1&query=${i.map_lat},${i.map_lng}`;
const linkCls = 'flex items-center gap-2 text-brand-blue-700 text-sm font-medium border border-brand-blue-100 rounded-lg px-3 py-2 hover:bg-brand-blue-50 hover:border-brand-blue-600 transition-all';
const Hero = () => <Banner id="contact_hero" />;

function Emergency() {
  const s = useSection('contact_emergency');
  const info = useSiteInfo();
  return (
    <div className="bg-brand-red-500 py-3 px-4 text-white text-center text-sm">
      <div className="flex items-center justify-center gap-2">
        <AlertCircle className="w-4 h-4 animate-pulse shrink-0" />
        <strong>{s.t('text')}</strong>
        <a href={telHref(info.emergency_phone)} className="font-bold hover:underline">{info.emergency_phone}</a>
      </div>
    </div>
  );
}

function Main() {
  const s = useSection('contact_main');
  const info = useSiteInfo();
  const mapsUrl = mapsLink(info);
  return (
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12">

          {/* Left: Info */}
          <div>
            <h2 className="text-3xl font-bold text-brand-ink mb-6 gold-underline"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              {s.t('title')}
            </h2>

            <div className="space-y-4">
              {/* Address */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink mb-0.5">{s.t('address')}</p>
                  <p className="text-brand-body text-sm">
                    {info.address_lines.map((l, i) => <span key={i} className="block">{l}</span>)}
                  </p>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-brand-blue-700 text-xs font-semibold mt-2 hover:text-brand-blue-600 transition-colors">
                    {s.t('directions')} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Phones */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-brand-ink mb-1">{s.t('phones')}</p>
                  <div className="space-y-1">
                    {info.phones.map(({ number: n, label }, idx) => ({ n, label, emg: idx === 0 })).map(({ n, label, emg }) => (
                      <div key={n}>
                        <a href={`tel:${n.replace(/\s/g, '')}`}
                          className={`font-bold text-base hover:underline transition-colors ${emg ? 'text-brand-red-500' : 'text-brand-blue-700'}`}>
                          {n}
                        </a>
                        <span className="text-brand-muted text-xs ml-2">— {label}</span>
                      </div>
                    ))}
                  </div>
                  <a href={waHref(info.whatsapp, "Bonjour, je voudrais plus d'informations")}
                    target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-3 bg-success text-success-ink px-3 py-1.5 rounded-lg text-xs font-semibold hover:brightness-105 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {s.t('whatsapp')}
                  </a>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink mb-0.5">{s.t('email')}</p>
                  <a href={`mailto:${info.email}`} className="text-brand-blue-700 hover:text-brand-blue-600 text-sm transition-colors">{info.email}</a>
                  <p className="text-brand-muted text-xs mt-0.5">{s.t('email_note')}</p>
                </div>
              </div>

              {/* Hours */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div className="w-full">
                  <p className="font-semibold text-brand-ink mb-2">{s.t('hours')}</p>
                  {info.hours.map(({ days, hours, emergency: red }) => (
                    <div key={days} className="flex justify-between text-sm py-1.5 border-b border-brand-blue-100 last:border-0">
                      <span className={`${red ? 'text-brand-red-500 font-semibold' : 'text-brand-body'}`}>{days}</span>
                      <span className={`font-bold ${red ? 'text-brand-red-500' : 'text-brand-blue-700'}`}>{hours}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social */}
              <div className="p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <p className="font-semibold text-brand-ink mb-3">{s.t('follow')}</p>
                <div className="flex gap-3">
                  <a href={info.facebook_url}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                    <FaFacebookF className="w-4 h-4" /> Facebook
                  </a>
                  <a href={info.instagram_url}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                    <FaInstagram className="w-4 h-4" /> Instagram
                  </a>
                </div>
              </div>

              {/* Legal */}
              {s.has('legal_text') && <div className="p-4 bg-brand-blue-50 rounded-xl border border-brand-blue-100">
                <p className="font-semibold text-brand-blue-700 text-xs uppercase tracking-wide mb-2">{s.t('legal')}</p>
                <p className="text-xs text-brand-muted whitespace-pre-line leading-5" translate="no">{s.t('legal_text')}</p>
              </div>}
            </div>
          </div>

          {/* Right: Form */}
          <div>
            <div className="bg-white rounded-2xl shadow-md p-8 border border-brand-blue-100">
              <h2 className="text-3xl font-bold text-brand-ink mb-1 gold-underline"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                {s.t('form_title')}
              </h2>
              <p className="text-brand-muted text-sm mt-4 mb-6">{s.t('form_text')}</p>

              <ContactForm />
            </div>

            {/* Partner Links */}
            <div className="mt-6 p-5 bg-white rounded-xl shadow-sm border border-brand-blue-100">
              <p className="font-semibold text-brand-ink mb-3 text-sm">{s.t('links_title')}</p>
              <div className="grid grid-cols-2 gap-2">
                {s.list('links').filter(x => x.has('label')).map((x, i) => <SmartLink key={i} href={x.s('href')} className={linkCls}>{x.t('label')}</SmartLink>)}
                {s.on('social') && <><a href={info.facebook_url} target="_blank" rel="noopener noreferrer" className={linkCls}>📘 Facebook</a><a href={waHref(info.whatsapp)} target="_blank" rel="noopener noreferrer" className={linkCls}>💬 WhatsApp</a></>}
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}

function Map() {
  const s = useSection('contact_map');
  const info = useSiteInfo();
  return (
    <section className={`pb-16 ${wrap}`}>
      {s.has('title') && <h2 className="text-2xl font-bold text-brand-ink mb-4 gold-underline" style={display}>{s.t('title')}</h2>}
      <ContactMapWrapper />
      <p className="text-brand-muted text-xs mt-3 text-center">
        {s.t('text')}{s.has('text') && s.has('open') && ' · '}
        <a href={mapsLink(info)} target="_blank" rel="noopener noreferrer" className="text-brand-blue-700 hover:underline">{s.t('open')}</a>
      </p>
    </section>
  );
}

const VIEW: Record<string, ComponentType> = { contact_hero: Hero, contact_emergency: Emergency, contact_main: Main, contact_map: Map };
export default function ContactSections() {
  return <Sections view={VIEW} />;
}
