import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import { subscribeNewsletter } from '../../services/newsletterService.js';

export default function NewsletterSection() {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ email }) => {
    try {
      await subscribeNewsletter(email);
      setDone(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section
      className="grid items-center gap-5 border-y border-brand-700 bg-brand-50 p-6 sm:p-8 lg:grid-cols-2 dark:bg-brand-900/20"
      aria-labelledby="newsletter-title"
    >
      <div>
        <h2 id="newsletter-title" className="text-2xl font-bold">
          The DevVerse newsletter
        </h2>
        <p className="mt-1 text-ink-600 dark:text-ink-300">
          A short selection of new articles by email. Unsubscribe anytime.
        </p>
      </div>

      {done ? (
        <p className="flex items-center gap-2 font-medium text-brand-800 dark:text-brand-300" role="status">
          <CheckCircle2 size={18} /> Check your inbox to confirm your subscription.
        </p>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3 sm:flex-row sm:items-start"
          noValidate
        >
          <div className="flex-1 text-left">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="input text-ink-900 dark:text-white"
              aria-invalid={!!errors.email}
              {...register('email', {
                required: 'Enter your email address',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
              })}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Loader2 size={16} className="animate-spin" />} Subscribe
          </button>
        </form>
      )}
    </section>
  );
}
