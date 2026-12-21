import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Lock,
  ShieldCheck,
  Smartphone,
  SmilePlus,
  Sparkles,
} from 'lucide-react';
import { Button, Card } from '../../components/common';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { useAuth } from '../../hooks/useAuth';

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Build Emotional Self-Awareness',
    description:
      'Consistent 10-second check-ins turn fleeting feelings into clear patterns you can actually reflect on and act upon.',
    tone: 'bg-wellness-primarySoft text-wellness-primaryDark',
  },
  {
    icon: Activity,
    title: 'Spot Triggers & Supportive Habits',
    description:
      'Track sleep quality, stress levels, and everyday activities alongside each mood to discover what steadies your day.',
    tone: 'bg-wellness-secondarySoft text-[#2F75B5]',
  },
  {
    icon: Lock,
    title: 'Reflect in a Private Sanctuary',
    description:
      'Pair mood check-ins with encrypted, owner-isolated journal entries that never leak into public views or analytics.',
    tone: 'bg-wellness-accentSoft text-wellness-accentDark',
  },
];

const FEATURES = [
  {
    icon: SmilePlus,
    title: 'Expressive Daily Mood Log',
    description:
      'Choose from 10 distinct emotional states with intensity sliders, emotion tags, activities, sleep, and stress ratings.',
  },
  {
    icon: BookOpen,
    title: 'Private Personal Journal',
    description:
      'Write rich reflections, link them to specific mood entries, tag emotions, and filter your personal archive anytime.',
  },
  {
    icon: BarChart3,
    title: 'Live Mood Analytics',
    description:
      'Explore daily, weekly, and monthly trends, mood distribution, weekday rhythms, and activity correlations from your real records.',
  },
  {
    icon: Sparkles,
    title: 'Personalized Wellness Insights',
    description:
      'Receive gentle, data-driven observations generated strictly from your recorded streaks, sleep ratings, and activities.',
  },
  {
    icon: ShieldCheck,
    title: 'Security-First Architecture',
    description:
      'Argon2id password hashing, rotating JWT refresh tokens, rate limiting, and strict per-user data ownership checks.',
  },
  {
    icon: Smartphone,
    title: 'Ready for Future Mobile Sync',
    description:
      'Powered by a shared platform-independent FastAPI backend designed to serve both web and future Android/iOS apps seamlessly.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your private account',
    description: 'Sign up securely in seconds with your name, email, and a strong password.',
  },
  {
    step: '02',
    title: 'Log daily moods & reflections',
    description: 'Record how you feel, note stress or sleep, attach activities, and add private journal notes.',
  },
  {
    step: '03',
    title: 'Uncover meaningful patterns',
    description: 'Watch your personalized dashboard and interactive analytics grow richer with every check-in.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-wellness-bg">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-wellness-hero border-b border-wellness-border/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-wellness-border px-3.5 py-1.5 text-xs font-semibold text-wellness-primaryDark shadow-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Calm, privacy-first emotional wellness tracking
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-wellness-text leading-[1.12]">
                Understand your emotions,{' '}
                <span className="text-wellness-gradient">
                  one mindful check-in
                </span>{' '}
                at a time.
              </h1>

              <p className="text-base sm:text-lg text-wellness-muted leading-relaxed max-w-xl">
                SerenePulse helps you record daily moods, keep a deeply private journal, and visualize real emotional patterns across weeks and months — all backed by a unified API ready for web and mobile.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isAuthenticated ? (
                  <Link to="/dashboard">
                    <Button size="lg" icon={ArrowRight}>
                      Go to Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register">
                      <Button size="lg" icon={ArrowRight}>
                        Start Tracking Free
                      </Button>
                    </Link>
                    <Link to="/login">
                      <Button variant="secondary" size="lg">
                        Sign in
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-wellness-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-wellness-accentDark" aria-hidden="true" />
                  No fake stats or sample clutter
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-wellness-primary" aria-hidden="true" />
                  Private, owner-isolated journals
                </span>
              </div>
            </div>

            {/* Decorative interface preview card (clearly illustrative product preview) */}
            <div className="lg:col-span-5 animate-fade-up">
              <div className="rounded-3xl bg-white/90 backdrop-blur border border-wellness-border shadow-2xl shadow-wellness-primary/10 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-wellness-muted">
                      Your Daily Check-In
                    </p>
                    <p className="text-lg font-bold text-wellness-text mt-0.5">
                      How does today feel?
                    </p>
                  </div>
                  <span className="h-10 w-10 rounded-2xl bg-wellness-gradient flex items-center justify-center text-white shadow-soft">
                    <SmilePlus className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {[
                    { e: '😄', l: 'Joy', bg: '#E9F8F1' },
                    { e: '😌', l: 'Calm', bg: '#ECF5FE' },
                    { e: '😐', l: 'Neutral', bg: '#F1F2F8' },
                    { e: '😰', l: 'Anxious', bg: '#FEF5E9' },
                    { e: '🤩', l: 'Excited', bg: '#F2EEFE' },
                  ].map((m) => (
                    <div
                      key={m.l}
                      style={{ backgroundColor: m.bg }}
                      className="rounded-2xl py-3 flex flex-col items-center justify-center gap-1"
                    >
                      <span className="text-xl" aria-hidden="true">{m.e}</span>
                      <span className="text-[11px] font-semibold text-wellness-text">{m.l}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-wellness-soft p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-wellness-primaryDark">Built for Clarity</span>
                    <span className="text-wellness-muted">Real DB-driven charts</span>
                  </div>
                  <div className="h-16 flex items-end gap-2" aria-hidden="true">
                    {[38, 55, 48, 72, 66, 86, 78].map((h, idx) => (
                      <div
                        key={idx}
                        style={{ height: `${h}%` }}
                        className="flex-1 rounded-t-lg bg-wellness-gradient opacity-85"
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-wellness-muted pt-1">
                  <span>Web app live · Mobile API ready</span>
                  <span className="font-semibold text-wellness-primaryDark">FastAPI + MongoDB</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section id="benefits" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-wellness-primaryDark">
              Why Track Your Mood
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-wellness-text">
              Small daily reflections create lasting clarity
            </h2>
            <p className="mt-3 text-sm sm:text-base text-wellness-muted">
              Understanding emotional rhythms helps you recognize what nurtures calm, catch burnout early, and reflect with kindness.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, title, description, tone }) => (
              <Card key={title} className="space-y-3.5 hover:shadow-soft transition-shadow">
                <div className={`h-11 w-11 rounded-2xl flex items-center justify-center ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-wellness-text">{title}</h3>
                <p className="text-sm text-wellness-muted leading-relaxed">{description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-white border-y border-wellness-border/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-wellness-primaryDark">
                Everything You Need
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-wellness-text">
                Thoughtful tools for everyday mental wellness
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-wellness-border/80 bg-wellness-bg/50 p-6 space-y-3 hover:bg-white hover:shadow-card transition-all"
                >
                  <div className="h-10 w-10 rounded-xl bg-wellness-primarySoft text-wellness-primary flex items-center justify-center">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-wellness-text">{title}</h3>
                  <p className="text-sm text-wellness-muted leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-wellness-primaryDark">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-wellness-text">
              Simple by design, deeply insightful over time
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map(({ step, title, description }) => (
              <Card key={step} className="relative overflow-hidden">
                <span className="text-5xl font-extrabold text-wellness-primarySoft select-none">
                  {step}
                </span>
                <h3 className="text-lg font-bold text-wellness-text mt-2">{title}</h3>
                <p className="text-sm text-wellness-muted mt-1.5 leading-relaxed">{description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Privacy CTA */}
        <section id="privacy" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="rounded-3xl bg-wellness-gradient p-[1px] shadow-soft">
            <div className="rounded-[23px] bg-white px-6 py-12 sm:px-12 text-center space-y-5">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-wellness-accentSoft text-wellness-accentDark flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-wellness-text">
                Your emotional space belongs strictly to you
              </h2>
              <p className="text-sm sm:text-base text-wellness-muted max-w-xl mx-auto leading-relaxed">
                Every mood record and journal entry is scoped to your verified JWT identity on our FastAPI backend. Export your complete personal dataset or permanently delete your account anytime.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                  <Button size="lg" icon={ArrowRight}>
                    {isAuthenticated ? 'Open Your Dashboard' : 'Create Free Account'}
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link to="/login">
                    <Button variant="secondary" size="lg">
                      I already have an account
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
