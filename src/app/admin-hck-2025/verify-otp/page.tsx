import { redirect } from 'next/navigation';

/** Two-step OTP sign-in was never wired up; old links go to the sign-in page. */
export default function VerifyOtpPage() {
  redirect('/admin-hck-2025');
}
