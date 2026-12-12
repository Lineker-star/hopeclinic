'use client';
import Link from 'next/link';
import { Phone, Mail, MapPin, Clock, MessageCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import ContactMapWrapper from '@/components/map/ContactMapWrapper';
import ContactForm from '@/components/contact/ContactForm';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';

export default function ContactPage() {
  const info = useSiteInfo();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${info.map_lat},${info.map_lng}`;
  return (
    <div className="bg-surface-soft">
      {/* Hero */}
      <div className="page-hero relative py-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/site/page-contact.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
          <span className="brand-kicker">Get In Touch</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            Contact Us
          </h1>
          <p className="text-brand-blue-50">We&apos;re here to help — reach out anytime</p>
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50">
            <Link href="/" className="hover:text-brand-yellow-300">Home</Link>
            <span>/</span>
            <span className="font-bold text-white">Contact</span>
          </nav>
        </div>
      </div>

      {/* Emergency strip */}
      <div className="bg-brand-red-500 py-3 text-white text-center text-sm">
        <div className="flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 animate-pulse" />
          <strong>Emergency Line (24/7):</strong>
          <a href={telHref(info.emergency_phone)} className="font-bold hover:underline">{info.emergency_phone}</a>
        </div>
      </div>

      {/* Contact Grid */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12">

          {/* Left: Info */}
          <div>
            <h2 className="text-3xl font-bold text-brand-ink mb-6 gold-underline"
              style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              Find Us
            </h2>

            <div className="space-y-4">
              {/* Address */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink mb-0.5">Address</p>
                  <p className="text-brand-body text-sm">
                    {info.address_lines.map((l, i) => <span key={i} className="block">{l}</span>)}
                  </p>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-brand-blue-700 text-xs font-semibold mt-2 hover:text-brand-blue-600 transition-colors">
                    Get Directions <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Phones */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-brand-ink mb-1">Phone Numbers</p>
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
                    Chat on WhatsApp
                  </a>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink mb-0.5">Email</p>
                  <a href={`mailto:${info.email}`} className="text-brand-blue-700 hover:text-brand-blue-600 text-sm transition-colors">{info.email}</a>
                  <p className="text-brand-muted text-xs mt-0.5">We respond within 24 hours</p>
                </div>
              </div>

              {/* Hours */}
              <div className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-brand-blue-100">
                <div className="w-11 h-11 rounded-xl bg-brand-blue-50 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 text-brand-blue-700" />
                </div>
                <div className="w-full">
                  <p className="font-semibold text-brand-ink mb-2">Working Hours</p>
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
                <p className="font-semibold text-brand-ink mb-3">Follow Us</p>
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
              <div className="p-4 bg-brand-blue-50 rounded-xl border border-brand-blue-100">
                <p className="font-semibold text-brand-blue-700 text-xs uppercase tracking-wide mb-2">Legal Registration</p>
                <div className="space-y-1 text-xs text-brand-muted">
                  <p>Arrêté de création: №3288/A/MINSANTE/SG/DOSTS/SDOS/SFSP du 28 Oct 2018</p>
                  <p>Arrêté d&apos;ouverture: №3136/A/MINSANTE/SG/DOSTS/SDOS/SFSP du 17 Août 2020</p>
                  <p>Fondation ZTF: Déclaration n°452/ADR/JO6/APPA, Avril 21, 2010, Yaoundé</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Form */}
          <div>
            <div className="bg-white rounded-2xl shadow-md p-8 border border-brand-blue-100">
              <h2 className="text-3xl font-bold text-brand-ink mb-1 gold-underline"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                Send a Message
              </h2>
              <p className="text-brand-muted text-sm mt-4 mb-6">We typically respond within 24 hours</p>

              <ContactForm />
            </div>

            {/* Partner Links */}
            <div className="mt-6 p-5 bg-white rounded-xl shadow-sm border border-brand-blue-100">
              <p className="font-semibold text-brand-ink mb-3 text-sm">Our Partners &amp; Affiliations</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '🌍 Mercy Works', href: 'https://www.mercyworks.site' },
                  { label: '📖 ZTF Foundation', href: 'https://www.ztffoundation.org' },
                  { label: '📘 Facebook', href: info.facebook_url },
                  { label: '💬 WhatsApp', href: waHref(info.whatsapp) },
                ].map(({ label, href }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-brand-blue-700 text-sm font-medium border border-brand-blue-100 rounded-lg px-3 py-2 hover:bg-brand-blue-50 hover:border-brand-blue-600 transition-all">
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-brand-ink mb-4 gold-underline"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}>
          Find Us on the Map
        </h2>
        <ContactMapWrapper />
        <p className="text-brand-muted text-xs mt-3 text-center">
          Quartier Koumé-Bonis, Bertoua, East Region, Cameroon
          {' '}·{' '}
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
            className="text-brand-blue-700 hover:underline">
            Open in Google Maps ↗
          </a>
        </p>
      </section>
    </div>
  );
}
