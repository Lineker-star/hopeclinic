import type { Metadata } from 'next';
import MoreClient from './MoreClient';
import { appLang } from '@/lib/app-i18n';

export const metadata: Metadata = { title: 'More', robots: { index: false, follow: true } };

export default async function MorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <MoreClient lang={appLang(locale)} />;
}
