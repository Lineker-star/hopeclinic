'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from '@/components/ui/SafeImage';
import Link from 'next/link';
import { X, ZoomIn, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { fetchList } from '@/lib/public-api';
import { galleryItems as SEED } from '@/data/gallery';

const categories = [
  { id: 'all',          label: 'All' },
  { id: 'facility',     label: 'Our Facilities' },
  { id: 'medical-team', label: 'Medical Team' },
  { id: 'campaigns',    label: 'Health Campaigns' },
  { id: 'equipment',    label: 'Medical Equipment' },
  { id: 'construction', label: 'Growth & Buildings' },
  { id: 'community',    label: 'Community' },
];

interface GalleryEntry { id: string; type: 'image' | 'video'; url: string; thumbnail?: string; category: string; caption: string }

const SEED_ENTRIES: GalleryEntry[] = SEED.map(g => ({ id: g.id, type: 'image', url: g.url, category: g.category, caption: g.caption }));

/** YouTube/Vimeo URL → embeddable URL (or null for direct video files). */
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`;
  return null;
}
function videoThumb(e: GalleryEntry): string {
  if (e.thumbnail) return e.thumbnail;
  const yt = e.url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return yt ? `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg` : '/images/site/page-gallery.webp';
}

async function fetchGallery(): Promise<GalleryEntry[]> {
  const rows = await fetchList<Record<string, unknown>>('gallery_items');
  const live = (rows ?? [])
    .filter(r => r.is_active !== false && (r.url || r.image_url))
    .map(r => ({
      id: String(r.id),
      type: (String(r.type ?? 'image').toLowerCase() === 'video' ? 'video' : 'image') as GalleryEntry['type'],
      url: String(r.url ?? r.image_url ?? ''),
      thumbnail: (r.thumbnail_url as string) || undefined,
      category: String(r.category ?? 'facility'),
      caption: String(r.caption ?? r.description ?? ''),
    }));
  return live.length ? live : SEED_ENTRIES;
}

const heights = ['h-52', 'h-64', 'h-48', 'h-72', 'h-56', 'h-60', 'h-44', 'h-68'];

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeTab, setActiveTab] = useState<'photos' | 'videos'>('photos');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [playing, setPlaying] = useState<GalleryEntry | null>(null);

  const { data: entries, loading } = useSupabaseRealtime<GalleryEntry[]>('gallery_items', fetchGallery, SEED_ENTRIES);

  const photos = useMemo(() => entries.filter(e => e.type === 'image'), [entries]);
  const videos = useMemo(() => entries.filter(e => e.type === 'video'), [entries]);
  const filtered = activeCategory === 'all' ? photos : photos.filter(p => p.category === activeCategory);
  const usedCategories = categories.filter(c => c.id === 'all' || photos.some(p => p.category === c.id));

  const step = useCallback((d: number) => {
    setLightboxIdx(i => (i === null || filtered.length === 0 ? null : (i + d + filtered.length) % filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    if (lightboxIdx === null && !playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setLightboxIdx(null); setPlaying(null); }
      if (lightboxIdx !== null && e.key === 'ArrowLeft') step(-1);
      if (lightboxIdx !== null && e.key === 'ArrowRight') step(1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [lightboxIdx, playing, step]);

  const current = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div className="bg-surface-soft min-h-screen">
      <div className="page-hero relative py-20 bg-cover bg-center" style={{ backgroundImage: "url('/images/site/page-gallery.webp')" }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative z-10 text-center text-white max-w-3xl mx-auto px-4">
          <span className="brand-kicker">10 Years in Pictures</span>
          <h1 className="text-4xl sm:text-5xl font-bold mt-2 mb-3" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Gallery &amp; Media</h1>
          <p className="text-brand-blue-50">Moments from our healing ministry in Koumé-Bertoua</p>
          <nav className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-blue-50" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand-yellow-300">Home</Link><span>/</span><span className="font-bold text-white">Gallery</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {videos.length > 0 && (
          <div className="flex justify-center gap-3 mb-8">
            {(['photos', 'videos'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                  activeTab === tab ? 'bg-brand-blue-700 text-white' : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600 hover:text-brand-blue-700'
                }`}>
                {tab === 'photos' ? `📷 ${photos.length} Photos` : `🎬 ${videos.length} Videos`}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'photos' && (
          <>
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {usedCategories.map(cat => {
                const count = cat.id === 'all' ? photos.length : photos.filter(p => p.category === cat.id).length;
                return (
                  <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      activeCategory === cat.id ? 'bg-brand-blue-700 text-white' : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600 hover:text-brand-blue-700'
                    }`}>
                    {cat.label} <span className="opacity-60">({count})</span>
                  </button>
                );
              })}
            </div>

            {loading && photos.length === 0 ? (
              <p className="text-center text-brand-muted py-16">Loading…</p>
            ) : filtered.length === 0 ? (
              <p className="text-center text-brand-muted py-16">No photos in this category yet.</p>
            ) : (
              <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
                {filtered.map((img, i) => (
                  <button key={img.id} type="button" onClick={() => setLightboxIdx(i)}
                    className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-shadow focus:outline-none focus:ring-2 focus:ring-brand-yellow-400"
                    aria-label={`Open photo: ${img.caption || 'Hope Clinic'}`}>
                    <div className={`relative w-full ${heights[i % heights.length]}`}>
                      <Image src={img.url} alt={img.caption} fill className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-blue-600/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <p className="text-white text-sm text-left font-medium">{img.caption}</p>
                    </div>
                    <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-4 h-4 text-brand-ink" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'videos' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map(v => (
              <button key={v.id} type="button" onClick={() => setPlaying(v)}
                className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow text-left">
                <div className="relative h-52">
                  <Image src={videoThumb(v)} alt={v.caption} fill className="object-cover" sizes="(max-width: 640px) 100vw, 33vw" />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                    <span className="w-16 h-16 rounded-full bg-brand-yellow-400 text-brand-ink flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                      <Play className="w-7 h-7 text-white ml-1" />
                    </span>
                  </div>
                </div>
                <p className="p-4 font-semibold text-brand-ink">{v.caption || 'Video'}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {current && (
        <div className="fixed inset-0 z-[90] bg-black/95 flex items-center justify-center p-4" onClick={() => setLightboxIdx(null)} role="dialog" aria-modal="true" aria-label="Photo viewer">
          <button className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" onClick={() => setLightboxIdx(null)} aria-label="Close">
            <X className="w-6 h-6" />
          </button>
          <button className="absolute left-2 sm:left-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" onClick={e => { e.stopPropagation(); step(-1); }} aria-label="Previous photo">
            <ChevronLeft className="w-7 h-7" />
          </button>
          <figure className="max-w-5xl w-full" onClick={e => e.stopPropagation()}>
            <div className="relative w-full h-[75vh]">
              <Image src={current.url} alt={current.caption} fill className="object-contain" sizes="100vw" />
            </div>
            <figcaption className="text-brand-blue-50 text-center mt-3 text-sm">
              {current.caption} <span className="text-brand-blue-50 ml-2">{(lightboxIdx ?? 0) + 1} / {filtered.length}</span>
            </figcaption>
          </figure>
          <button className="absolute right-2 sm:right-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" onClick={e => { e.stopPropagation(); step(1); }} aria-label="Next photo">
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>
      )}

      {playing && (
        <div className="fixed inset-0 z-[90] bg-black/95 flex items-center justify-center p-4" onClick={() => setPlaying(null)} role="dialog" aria-modal="true" aria-label="Video player">
          <button className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" onClick={() => setPlaying(null)} aria-label="Close">
            <X className="w-6 h-6" />
          </button>
          <div className="w-full max-w-4xl aspect-video" onClick={e => e.stopPropagation()}>
            {embedUrl(playing.url)
              ? <iframe src={embedUrl(playing.url)!} title={playing.caption || 'Video'} className="w-full h-full rounded-xl" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              : <video src={playing.url} controls autoPlay className="w-full h-full rounded-xl bg-black" />}
          </div>
        </div>
      )}
    </div>
  );
}
