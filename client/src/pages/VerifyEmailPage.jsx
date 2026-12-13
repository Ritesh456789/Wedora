import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified!');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed or link expired.');
      });
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <div className="card-luxury max-w-md p-8 text-center">
        {status === 'success' && <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />}
        {status === 'error' && <XCircle className="mx-auto h-12 w-12 text-burgundy" />}
        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">Email Verification</h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <Link to="/login" className="btn-primary mt-6 w-full">
          Continue to Sign In
        </Link>
      </div>
    </div>
  );
}
