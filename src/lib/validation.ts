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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment_date)) errors.push('Please choose a date');
  else {
    const d = new Date(`${appointment_date}T12:00:00`);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (Number.isNaN(d.getTime()) || d < today) errors.push('The appointment date must be today or later');
    if (d.getDay() === 0) errors.push('The clinic is closed on Sundays for consultations (emergencies 24/7)');
  }
  if (!/^\d{2}:\d{2}$/.test(appointment_time)) errors.push('Please choose a time slot');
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
