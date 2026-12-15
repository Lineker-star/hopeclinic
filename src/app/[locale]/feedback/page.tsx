import FeedbackClient from './FeedbackClient';
import { PageProvider } from '@/components/home/HomeContent';
import { getPageServer } from '@/lib/server-content';

// Publishing in the admin refreshes this page at once
export const revalidate = 300;

export default async function FeedbackPage() {
  return <PageProvider page="feedback" initial={await getPageServer('feedback')}><FeedbackClient /></PageProvider>;
}
