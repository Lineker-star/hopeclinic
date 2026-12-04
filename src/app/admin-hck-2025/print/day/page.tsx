'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Appt {
  id: string; reference_number: string; patient_name: string; patient_phone?: string | null;
  appointment_date: string; appointment_time: string; status: string; notes?: string | null; reason?: string | null;
  payment_status?: string | null; doctor?: { name?: string; title_prefix?: string } | null; department?: { name?: string } | null;
}

const LABEL: Record<string, string> = { PENDING: 'Pending', CONFIRMED: 'Confirmed', RESCHEDULED: 'Rescheduled', COMPLETED: 'Seen', CANCELLED: 'Cancelled', NO_SHOW: 'No-show' };
const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Printable reception list: /admin-hck-2025/print/day?date=YYYY-MM-DD[&to=YYYY-MM-DD] */
export default function PrintDay() {
  const [rows, setRows] = useState<Appt[] | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const from = q.get('date') ?? '';
    const to = q.get('to') ?? from;
    setRange({ from, to });
    fetch(`/api/admin/appointments?from=${from}&to=${to}`, { cache: 'no-store' })
      .then(r => (r.status === 401 ? Promise.reject(new Error('auth')) : r.ok ? r.json() : Promise.reject(new Error('load'))))
      .then((d: Appt[]) => {
        setRows(d.filter(a => a.status !== 'CANCELLED'));
        setTimeout(() => window.print(), 400);
      })
      .catch(e => setError(e.message === 'auth' ? 'Please sign in to the admin dashboard first.' : 'Could not load appointments.'));
  }, []);

  const days = rows ? [...new Set(rows.map(r => r.appointment_date))].sort() : [];

  return (
    <div className="bg-white text-black min-h-screen p-6 print:p-0 text-[13px]" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <style>{'@page { size: A4; margin: 12mm; } @media print { .no-print { display: none !important; } tr { break-inside: avoid; } }'}</style>
      <div className="flex items-start justify-between border-b-2 border-black pb-2 mb-4">
        <div>
          <p className="text-xs tracking-widest font-bold">HOPE CLINIC KOUMÉ</p>
          <h1 className="text-xl font-bold">Appointments · {range.from && fmt(range.from)}{range.to && range.to !== range.from ? ` – ${fmt(range.to)}` : ''}</h1>
        </div>
        <button type="button" onClick={() => window.print()} className="no-print border border-black rounded px-3 py-1.5 text-sm">Print</button>
      </div>
      {error && <p className="text-red-700">{error} <Link className="underline" href="/admin-hck-2025">Sign in</Link></p>}
      {!rows && !error && <p>Loading…</p>}
      {rows && rows.length === 0 && <p>No appointments.</p>}
      {days.map(d => (
        <section key={d} className="mb-6">
          {days.length > 1 && <h2 className="font-bold text-base mb-1">{fmt(d)}</h2>}
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left border-b border-black">
                {['Time', 'Patient', 'Phone', 'Service / doctor', 'Reason', 'Status', 'Arrived ✓'].map(h => <th key={h} className="py-1 pr-2">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows!.filter(r => r.appointment_date === d).map(a => (
                <tr key={a.id} className="border-b border-gray-300 align-top">
                  <td className="py-1.5 pr-2 font-bold whitespace-nowrap">{String(a.appointment_time).slice(0, 5)}</td>
                  <td className="py-1.5 pr-2">{a.patient_name}<br /><span className="text-[11px] text-gray-600">{a.reference_number}</span></td>
                  <td className="py-1.5 pr-2 whitespace-nowrap">{a.patient_phone ?? ''}</td>
                  <td className="py-1.5 pr-2">{[a.department?.name || a.notes?.match(/Department:\s*([^·]+)/)?.[1]?.trim(), a.doctor?.name ? `${a.doctor.title_prefix ?? 'Dr.'} ${a.doctor.name}` : a.notes?.match(/Doctor:\s*([^·]+)/)?.[1]?.trim()].filter(Boolean).join(' · ')}</td>
                  <td className="py-1.5 pr-2 max-w-[14rem]">{a.reason}</td>
                  <td className="py-1.5 pr-2">{LABEL[a.status] ?? a.status}{a.payment_status === 'PAID' ? ' · Paid' : ''}</td>
                  <td className="py-1.5"><span className="inline-block w-4 h-4 border border-black" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p className="text-[11px] text-gray-600 mt-6">Printed {new Date().toLocaleString('en-GB')} · Confidential patient information</p>
    </div>
  );
}
