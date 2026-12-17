'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { BACKEND_URL } from '@/utils/api';
import { useToast } from '@/context/ToastContext';

const GoogleLogoIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export default function HeroInstituteRegisterCard({
  session,
  sessionStatus,
  onOpenCategoriesPopup,
}) {
  const { showToast } = useToast();

  const [mode, setMode] = useState('register'); // 'register' | 'login'
  const [step, setStep] = useState(1); // 1: Form, 2: OTP
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  // Auth settings & OTP states
  const [authSettings, setAuthSettings] = useState({
    allowNewRegistrations: true,
    registrationClosedMessage: '',
    manualRegistrationOtpMode: 'whatsapp',
  });
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpUserId, setOtpUserId] = useState('');
  const [otpUserPhone, setOtpUserPhone] = useState('');
  const [otpUserEmail, setOtpUserEmail] = useState('');
  const [activeOtpChannel, setActiveOtpChannel] = useState('whatsapp');
  const [otpPreview, setOtpPreview] = useState('');
  const [resendTimer, setResendTimer] = useState(45);
  const [canResend, setCanResend] = useState(false);

  const otpInputRefs = useRef([]);

  useEffect(() => {
    let mounted = true;
    const loadSettings = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/apis/v1/auth/settings`);
        const json = await res.json();
        if (mounted && res.ok && json.success && json.data) {
          setAuthSettings(json.data);
          if (json.data.manualRegistrationOtpMode) {
            setActiveOtpChannel(json.data.manualRegistrationOtpMode);
          }
          if (json.data.allowNewRegistrations === false) {
            setMode('login');
          }
        }
      } catch {
        // Fallback to defaults
      }
    };
    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.getElementById('google-client-script')) return;
    const script = document.createElement('script');
    script.id = 'google-client-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (step !== 2 || canResend) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step, canResend]);

  const clearMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
    setFieldErrors({ fullName: '', email: '', phone: '', password: '' });
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const handleSuccessAndOpenCategories = () => {
    showToast({
      type: 'success',
      title: mode === 'register' ? 'Account Created!' : 'Welcome Back!',
      message: 'Now select your institute category to start listing.',
      duration: 4500,
    });
    onOpenCategoriesPopup?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearMessages();

    if (mode === 'register') {
      if (authSettings.allowNewRegistrations === false) {
        setErrorMsg(
          authSettings.registrationClosedMessage ||
            'New registrations are currently paused. Please sign in.'
        );
        return;
      }
      const nextErrors = { fullName: '', email: '', phone: '', password: '' };
      if (!fullName.trim()) {
        nextErrors.fullName = 'Please enter your full name.';
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        nextErrors.email = 'Please enter a valid email address.';
      }

      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const otpMode = authSettings.manualRegistrationOtpMode || 'whatsapp';
      if (otpMode === 'whatsapp' || otpMode === 'both') {
        if (!cleanPhone || cleanPhone.length < 10) {
          nextErrors.phone = 'Please enter a valid 10-digit mobile number.';
        }
      } else if (cleanPhone && cleanPhone.length < 10) {
        nextErrors.phone = 'Mobile number must be at least 10 digits.';
      }

      if (!password || password.length < 6) {
        nextErrors.password = 'Password must be at least 6 characters.';
      }

      if (nextErrors.fullName || nextErrors.email || nextErrors.phone || nextErrors.password) {
        setFieldErrors(nextErrors);
        return;
      }

      setIsLoading(true);
      try {
        const res = await fetch(`${BACKEND_URL}/apis/v1/auth/register-with-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: cleanPhone || '',
            password,
            registration_path:
              typeof window !== 'undefined'
                ? window.location.pathname + window.location.search
                : '/institute-categories',
          }),
        });
        const data = await res.json();

        if (res.ok && data.success) {
          if (!data.data?.requiresOtp && data.data?.token) {
            const loginResult = await signIn('credentials', {
              authType: 'session-token',
              rawToken: data.data.token,
              redirect: false,
            });
            if (loginResult?.ok) {
              handleSuccessAndOpenCategories();
              return;
            }
          }

          setActiveOtpChannel(data.data?.otpChannel || otpMode);
          setOtpUserId(data.data?.userId || '');
          setOtpUserEmail(email.trim().toLowerCase());
          setOtpUserPhone(cleanPhone || '');
          if (data.data?.otpPreview) setOtpPreview(data.data.otpPreview);
          setStep(2);
          setResendTimer(45);
          setCanResend(false);
          setInfoMsg(
            data.message || 'Enter the 6-digit OTP sent to verify your account.'
          );
        } else {
          const is409 =
            res.status === 409 ||
            data.message?.toLowerCase().includes('already exists') ||
            data.message?.toLowerCase().includes('already registered');
          if (is409) {
            setErrorMsg(
              data.message ||
                'Account already exists with this email or mobile. Please sign in.'
            );
            setMode('login');
          } else {
            setErrorMsg(data.message || 'Registration failed. Please check your details.');
          }
        }
      } catch (err) {
        setErrorMsg(err.message || 'Unable to connect. Please try again.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Login mode
    const loginErrors = { fullName: '', email: '', phone: '', password: '' };
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      loginErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      loginErrors.password = 'Please enter your password.';
    }
    if (loginErrors.email || loginErrors.password) {
      setFieldErrors(loginErrors);
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.ok) {
        handleSuccessAndOpenCategories();
      } else {
        setErrorMsg(result?.error || 'Invalid email or password.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    clearMessages();
    setIsGoogleLoading(true);

    const clientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      '1042397296894-v5b2gc22rpu2fk4mvcpbl2c4glfpnnqb.apps.googleusercontent.com';

    if (typeof window !== 'undefined' && window.google?.accounts?.oauth2) {
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'email profile openid',
          callback: async (tokenResponse) => {
            if (!tokenResponse?.access_token) {
              setIsGoogleLoading(false);
              return;
            }
            try {
              const profileRes = await fetch(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                {
                  headers: {
                    Authorization: `Bearer ${tokenResponse.access_token}`,
                  },
                }
              );
              const profile = await profileRes.json();
              if (!profile?.email) {
                setErrorMsg('Could not retrieve Google profile email.');
                return;
              }

              const res = await fetch(`${BACKEND_URL}/apis/v1/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: profile.email.toLowerCase().trim(),
                  name: profile.name || profile.email.split('@')[0],
                  google_id: profile.sub,
                  image: profile.picture || '',
                  registration_path:
                    typeof window !== 'undefined'
                      ? window.location.pathname + window.location.search
                      : '/institute-categories',
                }),
              });
              const data = await res.json();

              if (res.ok && data.success && data.data?.token) {
                const loginResult = await signIn('credentials', {
                  authType: 'session-token',
                  rawToken: data.data.token,
                  redirect: false,
                });
                if (loginResult?.ok) {
                  handleSuccessAndOpenCategories();
                  return;
                }
              }

              if (res.ok && data.success && data.data?.requiresOtp) {
                setOtpUserId(data.data?.userId || '');
                setOtpUserEmail(profile.email);
                setOtpUserPhone(data.data?.phone || phone || '');
                if (data.data?.otpChannel) setActiveOtpChannel(data.data.otpChannel);
                if (data.data?.otpPreview) setOtpPreview(data.data.otpPreview);
                setStep(2);
                setResendTimer(45);
                setCanResend(false);
                setInfoMsg(data.message || 'Please enter the OTP to activate your account.');
              } else {
                setErrorMsg(data.message || 'Google sign-in failed. Please try email.');
              }
            } catch {
              setErrorMsg('Google authentication error. Please try email registration.');
            } finally {
              setIsGoogleLoading(false);
            }
          },
          error_callback: () => {
            setIsGoogleLoading(false);
            setErrorMsg('Google sign-in popup was closed.');
          },
        });
        client.requestAccessToken();
        return;
      } catch {
        // Fallback below
      }
    }

    signIn('google', {
      callbackUrl: '/institute-categories?listStep=categories',
    });
  };

  const handleOtpDigitChange = (index, value) => {
    const digit = value.replace(/[^0-9]/g, '').slice(-1);
    const updated = [...otpDigits];
    updated[index] = digit;
    setOtpDigits(updated);
    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    clearMessages();
    const fullOtp = otpDigits.join('').trim();
    if (fullOtp.length < 6) {
      setErrorMsg('Please enter the complete 6-digit OTP.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn('credentials', {
        authType: 'otp-verify',
        userId: otpUserId,
        phone: otpUserPhone,
        email: otpUserEmail,
        otp: fullOtp,
        redirect: false,
      });

      if (result?.ok) {
        handleSuccessAndOpenCategories();
      } else {
        setErrorMsg(result?.error || 'Invalid or expired OTP. Please try again.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'OTP verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    clearMessages();
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: otpUserId,
          phone: otpUserPhone,
          email: otpUserEmail,
          channel: activeOtpChannel,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.data?.otpPreview) setOtpPreview(data.data.otpPreview);
        setInfoMsg(data.message || 'A new OTP has been sent.');
        setResendTimer(45);
        setCanResend(false);
        setOtpDigits(['', '', '', '', '', '']);
        otpInputRefs.current[0]?.focus();
      } else {
        setErrorMsg(data.message || 'Failed to resend OTP.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to resend OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  // Logged-in state card
  if (session?.user) {
    return (
      <div className="bg-white text-slate-900 rounded-2xl shadow-[0_20px_50px_-12px_rgba(3,20,45,0.45)] border border-white/80 p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-3">
          <CheckCircle2 size={14} />
          <span>Account Signed In</span>
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
          Ready to List Your Institute
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Signed in as{' '}
          <span className="font-semibold text-slate-800">
            {session.user.name || session.user.email}
          </span>
          . Select your institute category to continue.
        </p>

        <button
          type="button"
          onClick={() => onOpenCategoriesPopup?.()}
          className="mt-5 w-full py-3 px-4 rounded-xl bg-[#0b5aa3] hover:bg-[#084885] text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
        >
          <span>Select Institute Category</span>
          <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white text-slate-900 rounded-2xl shadow-[0_20px_50px_-12px_rgba(3,20,45,0.45)] border border-white/80 p-5 sm:p-6">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
            {step === 2
              ? 'Verify Your Account'
              : mode === 'register'
              ? 'Register Free & List Now'
              : 'Sign In to Continue'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {step === 2
              ? `Enter the 6-digit code sent via ${activeOtpChannel === 'email' ? 'Email' : 'WhatsApp'}`
              : 'Then choose your institute category'}
          </p>
        </div>

        {step === 1 && (
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                clearMessages();
                setMode('register');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#0b5aa3] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                clearMessages();
                setMode('login');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#0b5aa3] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
          </div>
        )}
      </div>

      {/* Inline Feedback */}
      {errorMsg && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {infoMsg && (
        <div className="mb-3 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-start gap-2">
          <ShieldCheck size={15} className="shrink-0 mt-0.5" />
          <span>
            {infoMsg}
            {otpPreview ? ` (Demo OTP: ${otpPreview})` : ''}
          </span>
        </div>
      )}

      {step === 2 ? (
        <form onSubmit={handleVerifyOtp} className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpInputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                className="w-10 h-11 text-center text-base font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0b5aa3] focus:ring-2 focus:ring-blue-100"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0b5aa3] hover:bg-[#084885] disabled:opacity-60 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                <span>Verify &amp; Open Categories</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                clearMessages();
              }}
              className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
            <button
              type="button"
              disabled={!canResend || isLoading}
              onClick={handleResendOtp}
              className={`font-semibold ${
                canResend
                  ? 'text-[#0b5aa3] hover:underline cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
              }`}
            >
              {canResend ? 'Resend OTP' : `Resend in ${resendTimer}s`}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          {mode === 'register' && (
            <div>
              <div className="relative">
                <User
                  size={15}
                  className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                    fieldErrors.fullName ? 'text-rose-400' : 'text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  placeholder="Full Name"
                  autoComplete="name"
                  className={`w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                    fieldErrors.fullName
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                      : 'border-slate-200 focus:border-[#0b5aa3] focus:ring-blue-100'
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="mt-1 pl-1 text-[11px] font-medium text-rose-600">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>
          )}

          <div>
            <div className="relative">
              <Mail
                size={15}
                className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  fieldErrors.email ? 'text-rose-400' : 'text-slate-400'
                }`}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="Email Address"
                autoComplete="email"
                className={`w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-[#0b5aa3] focus:ring-blue-100'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 pl-1 text-[11px] font-medium text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <div
                className={`flex items-center bg-slate-50/70 border rounded-xl focus-within:bg-white focus-within:ring-2 transition-all overflow-hidden ${
                  fieldErrors.phone
                    ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-100'
                    : 'border-slate-200 focus-within:border-[#0b5aa3] focus-within:ring-blue-100'
                }`}
              >
                <div className="flex items-center gap-1.5 pl-3 pr-2.5 py-2.5 border-r border-slate-200 text-xs font-semibold text-slate-600 shrink-0">
                  <Phone
                    size={14}
                    className={fieldErrors.phone ? 'text-rose-400' : 'text-slate-400'}
                  />
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/[^0-9]/g, ''));
                    clearFieldError('phone');
                  }}
                  placeholder="10-digit Mobile Number"
                  autoComplete="tel"
                  className="w-full px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1 pl-1 text-[11px] font-medium text-rose-600">
                  {fieldErrors.phone}
                </p>
              )}
            </div>
          )}

          <div>
            <div className="relative">
              <Lock
                size={15}
                className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  fieldErrors.password ? 'text-rose-400' : 'text-slate-400'
                }`}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                placeholder={
                  mode === 'register' ? 'Create Password (min 6 chars)' : 'Enter Password'
                }
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                className={`w-full pl-9 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.password
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-[#0b5aa3] focus:ring-blue-100'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 pl-1 text-[11px] font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading || sessionStatus === 'loading'}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0b5aa3] hover:bg-[#084885] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{mode === 'register' ? 'Creating Account...' : 'Signing In...'}</span>
              </>
            ) : (
              <>
                <span>
                  {mode === 'register'
                    ? 'Register & Choose Category'
                    : 'Sign In & Choose Category'}
                </span>
                <ArrowRight size={15} />
              </>
            )}
          </button>

          <div className="relative flex items-center justify-center my-1">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-2.5 text-[11px] font-semibold text-slate-400 uppercase">
              or
            </span>
            <div className="border-t border-slate-200 w-full" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading || isGoogleLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isGoogleLoading ? (
              <Loader2 size={15} className="animate-spin text-slate-500" />
            ) : (
              <GoogleLogoIcon />
            )}
            <span>Continue with Google</span>
          </button>

          <p className="text-[11px] text-center text-slate-400 leading-relaxed pt-0.5">
            By continuing, you agree to our{' '}
            <Link href="/terms-of-service" className="underline hover:text-slate-600">
              Terms of Service
            </Link>{' '}
            &amp;{' '}
            <Link href="/terms-and-conditions" className="underline hover:text-slate-600">
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      )}
    </div>
  );
}

