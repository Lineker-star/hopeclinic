import { isValidEmail } from './utils';
import { TIME_SLOTS, dateProblem, isSlotPast } from './booking';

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
  const dateErr = dateProblem(appointment_date);
  if (dateErr) errors.push(dateErr);
  if (!(TIME_SLOTS as readonly string[]).includes(appointment_time)) errors.push('Please choose a time slot');
  else if (!dateErr && isSlotPast(appointment_date, appointment_time)) errors.push('This time has already passed. Please choose a later slot');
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
