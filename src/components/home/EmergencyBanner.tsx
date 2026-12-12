import { Phone, AlertCircle } from 'lucide-react';

export default function EmergencyBanner() {
  return (
    <section className="bg-[linear-gradient(100deg,var(--brand-blue-600),var(--brand-blue-500)_55%,var(--brand-rose-300))] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left bg-white rounded-3xl shadow-brand-lg p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-brand-rose-100 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-7 h-7 text-brand-red-500 animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-brand-ink"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                Emergency? We&apos;re Here for You — 24/7
              </h2>
              <p className="text-brand-body text-sm mt-0.5">
                Our emergency team is always ready. Don&apos;t wait — call immediately.
              </p>
            </div>
          </div>
          <a href="tel:+237650441422"
            className="flex items-center gap-3 bg-brand-red-500 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-brand-red-600 transition-all shadow-lg hover:shadow-xl hover:scale-105 flex-shrink-0">
            <Phone className="w-5 h-5" />
            +237 650 441 422
          </a>
        </div>
      </div>
    </section>
  );
}
