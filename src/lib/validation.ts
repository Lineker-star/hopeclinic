import { isValidEmail } from './utils';

export const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validateAppointment(b: Record<string, unknown>) {
  const errors: string[] = [];
  const patient_name = str(b.patient_name ?? b.name, 120);
  const patient_email = str(b.patient_email ?? b.email, 160).toLowerCase();
  const patient_phone = str(b.patient_phone ?? b.phone, 40);
  const appointment_date = str(b.appointment_date ?? b.date, 10);
  const appointment_time = str(b.appointment_time ?? b.time, 5);
  const reason = str(b.reason, 2000);
  if (patient_name.length < 2) errors.push('Please enter your full name');
  if (!isValidEmail(patient_email)) errors.push('Please enter a valid email address');
  // Format only here; opening days, closed dates and slot rules are checked
  // against Admin → Schedule by the booking endpoint (getDayAvailability).
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment_date) || Number.isNaN(new Date(`${appointment_date}T12:00:00Z`).getTime())) errors.push('Please choose a date');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointment_time)) errors.push('Please choose a time slot');
  if (patient_phone && patient_phone.replace(/\D/g, '').length < 6) errors.push('Please enter a valid phone number, or leave it empty');
  if (reason.length < 3) errors.push('Please describe the reason for your visit');
  return {
    errors,
    value: {
      patient_name, patient_email, patient_phone: patient_phone || null,
      patient_country: str(b.patient_country, 60) || null,
      appointment_date, appointment_time, reason,
    },
  };
}

/** Bots fill hidden fields; humans don't. */
export const isHoneypotTripped = (b: Record<string, unknown>) => Boolean(str(b.website ?? b.company_url, 200));
