'use client';

import React, { useState, useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import {
  X,
  Phone,
  Mail,
  User,
  Sparkles,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react';
import { BACKEND_URL } from '@/utils/api';
import { toast } from '@/context/ToastContext';

export default function InstituteLeadModal({ isOpen, onClose, institute, onSuccess }) {
  const { data: session } = useSession();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    mobileNo: '',
    email: '',
    courseName: '',
    message: '',
  });

  const [googleProfile, setGoogleProfile] = useState(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Auto pre-fill if session exists
  useEffect(() => {
    if (session?.user) {
      setFormData((prev) => ({
        ...prev,
        name: session.user.name || prev.name || '',
        email: session.user.email || prev.email || '',
        mobileNo: session.user.phone || prev.mobileNo || '',
      }));
    }
  }, [session]);

  // Load Google Identity Services script on mount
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

  if (!isOpen || !institute) return null;

  // Handle Google Auth
  const handleGoogleSignIn = () => {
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
            if (tokenResponse?.access_token) {
              try {
                const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
                });
                const profile = await profileRes.json();

                if (profile?.email) {
                  setGoogleProfile(profile);
                  setFormData((prev) => ({
                    ...prev,
                    name: profile.name || prev.name || '',
                    email: profile.email || prev.email || '',
                  }));

                  // Register/Sign in on backend if possible
                  fetch(`${BACKEND_URL}/apis/v1/auth/google`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      access_token: tokenResponse.access_token,
                      google_id: profile.sub,
                      name: profile.name,
                      email: profile.email,
                      picture: profile.picture,
                    }),
                  }).catch(() => { });

                  setStep(2);
                }
              } catch (err) {
                console.error('Failed to get Google profile:', err);
                toast.error('Could not fetch Google profile.');
              }
            }
            setIsGoogleLoading(false);
          },
        });
        client.requestAccessToken();
        return;
      } catch (err) {
        console.error('Google client error:', err);
      }
    }
    setIsGoogleLoading(false);
    toast.info('Please enter your contact details below to enquire directly.');
  };

  // Validate form
  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Please enter your full name';
    const cleanPhone = formData.mobileNo.replace(/[^\d]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errs.mobileNo = 'Please enter a valid 10-digit mobile number';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Submit Lead
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        mobileNo: formData.mobileNo.trim(),
        email: formData.email.trim() || null,
        institute: institute._id || institute.slug,
        instituteName: institute.name,
        courseName: formData.courseName.trim() || null,
        message: formData.message.trim() || null,
        sourceType: googleProfile ? 'Google' : 'Website',
      };

      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onClose();
        if (onSuccess) onSuccess();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to submit admission enquiry.');
      }
    } catch (err) {
      console.error('Error submitting enquiry:', err);
      toast.error('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative text-left space-y-4">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100 mb-1.5">
            <Sparkles size={11} className="text-blue-500" />
            <span>Direct Admissions 2026-27</span>
          </div>
          <h3 className="text-xl font-black text-slate-900 leading-tight">
            Reserve Your Seat
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-blue-600 line-clamp-1 mt-0.5" title={institute.name}>
            {institute.name}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Get official callback, batch timings, and fee structures from verified admission staff.
          </p>
        </div>

        {/* STEP 2: Phone number confirmation after Google Sign-In */}
        {step === 2 ? (
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2 animate-in fade-in duration-200">
            {/* Google Profile Verified Pill */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2.5">
                {googleProfile?.picture ? (
                  <img
                    src={googleProfile.picture}
                    alt={googleProfile.name}
                    className="w-8 h-8 rounded-full border border-emerald-300"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                    {googleProfile?.name?.slice(0, 1) || 'G'}
                  </div>
                )}
                <div>
                  <span className="text-xs font-bold text-emerald-950 block leading-tight">
                    {googleProfile?.name}
                  </span>
                  <span className="text-[11px] text-emerald-700 block truncate max-w-[200px]">
                    {googleProfile?.email}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full shadow-2xs">
                <CheckCircle2 size={12} className="text-emerald-600" /> Verified
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                WhatsApp / Mobile Number *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 border-r border-slate-200 pr-2">
                  +91
                </span>
                <input
                  type="tel"
                  placeholder="Enter 10-digit mobile number"
                  value={formData.mobileNo}
                  onChange={(e) => {
                    setFormData({ ...formData, mobileNo: e.target.value });
                    if (errors.mobileNo) setErrors({ ...errors, mobileNo: null });
                  }}
                  className={`w-full pl-14 pr-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.mobileNo ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300'
                    }`}
                  autoFocus
                  required
                />
              </div>
              {errors.mobileNo && (
                <p className="text-[11px] font-semibold text-rose-500 mt-1">{errors.mobileNo}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Interested Course / Degree (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. MBA, B.Tech, UPSC Coaching..."
                value={formData.courseName}
                onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm py-2.5 rounded-xl transition shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{submitting ? 'Connecting...' : 'Submit Enquiry & Get Callback'}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </form>
        ) : (
          /* STEP 1: Main Form with Google Button + Direct Fields */
          <div className="space-y-3.5 pt-1">
            {/* Google One-Click Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 rounded-xl text-xs sm:text-sm font-bold text-slate-700 transition shadow-xs hover:shadow cursor-pointer disabled:opacity-50"
            >
              {isGoogleLoading ? (
                <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>Continue with Google (Fast & Free)</span>
            </button>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-2.5 text-[10px] uppercase font-bold tracking-wider text-slate-400 shrink-0">
                Or fill enquiry form
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            {/* Direct Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: null });
                    }}
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.name ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300'
                      }`}
                    required
                  />
                </div>
                {errors.name && (
                  <p className="text-[11px] font-semibold text-rose-500 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp / Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={formData.mobileNo}
                    onChange={(e) => {
                      setFormData({ ...formData, mobileNo: e.target.value });
                      if (errors.mobileNo) setErrors({ ...errors, mobileNo: null });
                    }}
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.mobileNo ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300'
                      }`}
                    required
                  />
                </div>
                {errors.mobileNo && (
                  <p className="text-[11px] font-semibold text-rose-500 mt-1">{errors.mobileNo}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address (Optional)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Interested Course / Query (Optional)
                </label>
                <div className="relative">
                  <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="e.g. Batch timings, fee structure, syllabus..."
                    value={formData.courseName}
                    onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm py-3 rounded-xl transition shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{submitting ? 'Connecting...' : 'Request Direct Call Back'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Security / Privacy footnote */}
        <div className="pt-2 text-center border-t border-slate-100">
          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck size={13} className="text-emerald-500" />
            <span>100% Free Service • Direct contact with official staff only</span>
          </p>
        </div>
      </div>
    </div>
  );
}

