import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('Reset instructions sent if account exists.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <div className="card-luxury w-full max-w-md p-6 sm:p-8">
        <h1 className="font-serif text-2xl font-semibold text-charcoal">Reset Password</h1>
        <p className="mt-1 text-sm text-muted">
          Enter your registered email address and we’ll send a reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl bg-champagne/60 p-4 text-sm text-charcoal">
            Check your inbox for password reset instructions.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-luxury"
            />
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          <Link to="/login" className="font-medium text-burgundy hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
