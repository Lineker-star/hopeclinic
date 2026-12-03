import type { Metadata } from 'next';
import AppointmentTracker from './AppointmentTracker';

export const metadata: Metadata = {
  title: 'Track My Appointment — Hope Clinic Koumé',
  description: 'Check the status of your Hope Clinic Koumé appointment with your booking reference and email.',
};

export default function DashboardPage() {
  return <AppointmentTracker />;
}
