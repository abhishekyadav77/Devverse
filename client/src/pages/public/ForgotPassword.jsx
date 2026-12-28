import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Loader2, MailCheck } from 'lucide-react';
import FormField from '../../components/common/FormField.jsx';
import ResetPassword from './ResetPassword.jsx';
import api from '../../services/api.js';
import { forgotPassword } from '../../services/authService.js';

export default function ForgotPassword() {
  const [channel, setChannel] = useState('email');
  const [account, setAccount] = useState('');
  const [message, setMessage] = useState('');
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      if (channel === 'link') setMessage(await forgotPassword(email));
      else {
        await api.post('/auth/otp', { email, channel });
        setAccount(email);
      }
    } catch (err) {
      setServerError(err.message);
    }
  };

  if (account) return <ResetPassword email={account} onBack={() => setAccount('')} />;
  if (message) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto text-brand-600" size={36} />
        <h1 className="mt-4 text-2xl font-bold">Check your email</h1>
        <p className="mt-2 text-sm text-ink-500">{message} The link works for 15 minutes.</p>
        <Link to="/login" className="btn-secondary mt-6">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Forgot your password?</h1>
      <p className="mt-2 text-sm text-ink-500">Choose how to recover access to your DevVerse account.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {serverError}
          </div>
        )}
        <div className="flex rounded-xl bg-ink-100 p-1 dark:bg-ink-800">
          {[
            ['email', 'Email OTP'],
            ['sms', 'SMS OTP'],
            ['link', 'Email link'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={channel === id}
              onClick={() => {
                setChannel(id);
                setServerError('');
              }}
              className={
                'flex-1 rounded-lg py-2 text-sm font-semibold ' +
                (channel === id ? 'bg-white shadow-sm dark:bg-ink-950' : '')
              }
            >
              {label}
            </button>
          ))}
        </div>
        {channel === 'sms' && (
          <p className="text-sm">
            We’ll text the Indian mobile number you previously verified under Account settings.
          </p>
        )}
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            aria-invalid={!!errors.email}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
            })}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 size={16} className="animate-spin" />}{' '}
          {channel === 'link' ? 'Send reset link' : 'Send verification code'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-medium text-brand-700 hover:underline dark:text-brand-300">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
