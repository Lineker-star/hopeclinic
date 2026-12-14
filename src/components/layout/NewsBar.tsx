'use client';
import { useCallback } from 'react';
import { RowText } from '@/components/home/HomeContent';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { useCampaign } from '@/hooks/useSiteSettings';
import { listOrFallback } from '@/lib/public-api';
import { isExpiredCampaignNews } from '@/lib/site-settings';

interface NewsItem { id: string; content: string; is_active: boolean; order_index: number }

const DEFAULTS: NewsItem[] = [
  { id: 'd1', content: '🏥 Hope Clinic Koumé — 10 Years of Excellence | 68,791 Patients Treated', is_active: true, order_index: 1 },
  { id: 'd2', content: '🌍 23 Health Campaigns | 15,726+ patients reached', is_active: true, order_index: 2 },
  { id: 'd3', content: '👶 Mother & Child Pavilion (B4) fully operational with Neonatal ICU', is_active: true, order_index: 3 },
  { id: 'd4', content: '📞 Emergency 24/7: +237 650 441 422 | WhatsApp: +237 650 441 422', is_active: true, order_index: 4 },
  { id: 'd5', content: '🏆 Hope Clinic eligible for Government Universal Health Coverage (CSU)', is_active: true, order_index: 5 },
];

export default function NewsBar() {
  const fetchNews = useCallback(async () => {
    const rows = await listOrFallback<NewsItem>('news_bar', DEFAULTS);
    return [...rows].sort((a, b) => a.order_index - b.order_index);
  }, []);
  const { data: items } = useSupabaseRealtime<NewsItem[]>('news_bar', fetchNews, DEFAULTS);

  const { campaign } = useCampaign();
  const visible = items.filter(i => i.is_active && i.content?.trim() && !isExpiredCampaignNews(i.content, campaign));
  if (visible.length === 0) return null;
  const doubled = [...visible, ...visible];

  return (
    <div className="bg-brand-blue-50 text-brand-ink py-2 overflow-hidden border-b border-brand-blue-100 group" aria-label="Latest news">
      <div className="flex animate-marquee whitespace-nowrap group-hover:[animation-play-state:paused]">
        {doubled.map((item, i) => (
          <span key={`${item.id}-${i}`} className="text-sm font-medium flex-shrink-0" aria-hidden={i >= visible.length}>
            <span className="mx-6"><RowText row={item} k="content" /></span>
            <span className="text-brand-yellow-500 text-lg leading-none align-middle mx-2">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
