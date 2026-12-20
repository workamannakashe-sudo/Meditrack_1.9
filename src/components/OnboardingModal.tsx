import {useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Calendar, CheckCircle2, HeartPulse, Phone, ShieldCheck, Sparkles, User} from 'lucide-react';
import {useAppStore} from '../store/useAppStore';

export function OnboardingModal() {
  const prefs = useAppStore((s) => s.prefs);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<'name' | 'mode'>('name');
  const [name, setName] = useState(prefs.userName ?? '');
  const [age, setAge] = useState(prefs.userAge ? String(prefs.userAge) : '');
  const [phone, setPhone] = useState(prefs.userPhone ?? '');
  const [nameError, setNameError] = useState('');
  const [ageError, setAgeError] = useState('');

  if (prefs.onboardingComplete) {
    return null;
  }

  const trimmedName = name.trim();
  const parsedAge = Number(age.trim());

  const handleDetailsSubmit = (e: FormEvent) => {
    e.preventDefault();
    let hasError = false;
    if (trimmedName.length < 2) {
      setNameError('Please enter your name (at least 2 letters).');
      hasError = true;
    } else {
      setNameError('');
    }
    if (!age.trim() || !Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setAgeError('Please enter a valid age between 1 and 120.');
      hasError = true;
    } else {
      setAgeError('');
    }
    if (hasError) return;
    setStep('mode');
  };

  const trimmedPhone = phone.trim();

  const handleChooseMode = (mode: 'real' | 'demo') => {
    completeOnboarding(trimmedName, parsedAge, trimmedPhone, mode);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--mt-bg)] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {/* Subtle organic backdrop matching MediTrack Lite */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] w-full opacity-55 dark:opacity-15"
        aria-hidden="true"
      >
        <path
          d="M680,0 C820,120 1050,60 1240,140 C1340,180 1400,200 1440,210 L1440,0 Z"
          fill="#CBECE8"
        />
        <path
          d="M420,260 C660,120 960,240 1220,90 C1320,30 1390,15 1440,10 L1440,280 C1180,320 760,360 420,260 Z"
          fill="#DCF3F0"
          opacity="0.7"
        />
      </svg>

      <div className="relative z-10 w-full max-w-xl rounded-3xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-6 shadow-2xl sm:p-8">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#04686C] text-white shadow-md">
            <HeartPulse className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 id="onboarding-title" className="text-xl font-bold tracking-tight text-[var(--mt-fg)] sm:text-2xl">
              MediTrack Lite
            </h1>
            <p className="text-xs text-[var(--mt-fg-muted)] sm:text-sm">
              Private medicine schedules, reminders &amp; lab report insights
            </p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-[var(--mt-fg-muted)]">
          <span
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step === 'name' ? 'bg-[#0F8B8D]' : 'bg-[#0F8B8D]'
            }`}
          />
          <span
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step === 'mode' ? 'bg-[#0F8B8D]' : 'bg-[var(--mt-border)]'
            }`}
          />
          <span className="tabular-nums pl-1">{step === 'name' ? '1 / 2' : '2 / 2'}</span>
        </div>

        {step === 'name' ? (
          <form onSubmit={handleDetailsSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <h2 className="text-lg font-bold text-[var(--mt-fg)]">
                Welcome! Tell us a bit about you
              </h2>
              <p className="mt-1 text-sm text-[var(--mt-fg-muted)]">
                Your name and age stay privately on this device and personalize your profile.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="onboarding-name" className="block text-sm font-semibold text-[var(--mt-fg)]">
                  Your Name
                </label>
                <div className="relative mt-2">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mt-fg-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="onboarding-name"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    placeholder="Enter your full name"
                    maxLength={60}
                    className="min-h-[52px] w-full rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] pl-10 pr-4 text-base text-[var(--mt-fg)] focus:border-[#0F8B8D] focus:outline-none"
                  />
                </div>
                {nameError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="onboarding-age" className="block text-sm font-semibold text-[var(--mt-fg)]">
                  Your Age
                </label>
                <div className="relative mt-2">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mt-fg-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="onboarding-age"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={120}
                    step={1}
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      if (ageError) setAgeError('');
                    }}
                    placeholder="Enter your age (years)"
                    className="min-h-[52px] w-full rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] pl-10 pr-4 text-base tabular-nums text-[var(--mt-fg)] focus:border-[#0F8B8D] focus:outline-none"
                  />
                </div>
                {ageError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {ageError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="onboarding-phone" className="block text-sm font-semibold text-[var(--mt-fg)]">
                  Mobile Number <span className="font-normal text-[var(--mt-fg-muted)]">(optional)</span>
                </label>
                <div className="relative mt-2">
                  <Phone
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mt-fg-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="onboarding-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210 (no OTP needed)"
                    maxLength={24}
                    className="min-h-[52px] w-full rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] pl-10 pr-4 text-base tabular-nums text-[var(--mt-fg)] focus:border-[#0F8B8D] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#04686C] px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#034F52]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <button
                type="button"
                onClick={() => setStep('name')}
                className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Change name or age</span>
              </button>
              <h2 className="text-lg font-bold text-[var(--mt-fg)]">
                Hi {trimmedName}, how would you like to start?
              </h2>
              <p className="mt-1 text-sm text-[var(--mt-fg-muted)]">
                You can switch between your own data and Demo Mode anytime from the top bar or Settings.
              </p>
            </div>

            <div className="space-y-3">
              {/* Live / Own Data Mode */}
              <button
                type="button"
                onClick={() => handleChooseMode('real')}
                className="group flex w-full items-start gap-4 rounded-2xl border-2 border-[#0F8B8D] bg-[#E6F4F4]/70 p-4 text-left transition-all hover:bg-[#D8EFEF] dark:border-[#22B5AB] dark:bg-[#103238]/70 dark:hover:bg-[#143F46]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#04686C] text-white">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[var(--mt-fg)]">
                      Use My Own Data (Live Mode)
                    </span>
                    <span className="rounded-md bg-[#04686C] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      Recommended
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--mt-fg-muted)]">
                    Clean private workspace under <strong>{trimmedName}</strong> (age {parsedAge}). No sample data — add your real medicines, scan packs/prescriptions, upload lab reports, and print Doctor Briefs.
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#04686C] dark:text-[#7CE4E5]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Enter Live Application</span>
                  </div>
                </div>
              </button>

              {/* Demo Mode */}
              <button
                type="button"
                onClick={() => handleChooseMode('demo')}
                className="group flex w-full items-start gap-4 rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-4 text-left transition-all hover:border-[#0F8B8D]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-base font-bold text-[var(--mt-fg)]">
                    Explore Demo Mode
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--mt-fg-muted)]">
                    Preview sample records (Ravi Deshmukh, 4 lab reports, adherence charts). You can still scan and add medicines or lab reports here too.
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--mt-fg-muted)] group-hover:text-[#04686C] dark:group-hover:text-[#7CE4E5]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Demo Data</span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
