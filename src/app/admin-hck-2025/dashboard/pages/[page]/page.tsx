import { notFound } from 'next/navigation';
import PageEditor from '@/components/admin/PageEditor';
import { isPageId } from '@/lib/pages';

/** Live editor of the page named in the address (see src/lib/pages.ts). */
export default async function EditPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  if (!isPageId(page)) notFound();
  return <PageEditor key={page} page={page} />;
}
