import { AlertCircle, BarChart3, FileSpreadsheet, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function GoogleMark() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
}

export function LoginScreen() {
  const { authBusy, authError, signInWithGoogle, clearAuthError } = useAuth();

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-50 text-slate-900">
      {/* Top Sign-In Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2744] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4.5 w-4.5"
                aria-hidden="true"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#0F2744]">
              ChainPulse
            </span>
          </div>

          <p className="text-xs font-medium text-slate-500">
            Supply Chain Story Desk · Sign In Required
          </p>
        </div>
      </header>

      {/* Main Split Sign-In Page */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
          {/* Left Executive Context Column */}
          <div className="flex flex-col justify-between bg-[#0F2744] p-8 text-white sm:p-10 lg:col-span-7">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-teal-300">
                Supply Chain Story Desk
              </p>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Turn operational data into decisions
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300">
                Sign in with your Google account to unlock the ChainPulse analytics workspace, executive Story Desk briefings, inventory reorder alerts, and Excel workbook explorer.
              </p>
            </div>

            <dl className="mt-8 space-y-5 border-t border-white/15 pt-7">
              <div className="flex items-start gap-3.5">
                <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                <div>
                  <dt className="text-sm font-semibold text-white">
                    OTIF, Transport &amp; Quality Analytics
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    Track On-Time, In-Full, defect rates, freight cost, and supplier reliability with dynamic multi-filtering.
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                <div>
                  <dt className="text-sm font-semibold text-white">
                    Context · Insight · Action Story Desk
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    Review plain-English operational narratives and prioritised manager actions synchronized to active filters.
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                <div>
                  <dt className="text-sm font-semibold text-white">
                    Excel Workbook Upload &amp; Exports
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    Upload custom workbooks in-browser, monitor warehouse reorder shortages, and export filtered CSV and TXT briefs.
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Right Sign-In Card Column */}
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Account Sign In
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                Welcome back
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Authenticate with Google to access the ChainPulse Supply Chain dashboard.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="mt-5 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <p className="leading-relaxed">{authError}</p>
                </div>
                <button
                  type="button"
                  onClick={clearAuthError}
                  aria-label="Dismiss authentication error"
                  className="rounded p-0.5 text-red-700 hover:bg-red-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="mt-7">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={authBusy}
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <GoogleMark />
                <span>{authBusy ? 'Signing in with Google...' : 'Sign in with Google'}</span>
              </button>
            </div>

            <div className="mt-6 flex items-start gap-2.5 border-t border-slate-100 pt-5 text-xs leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                Secured via Firebase Authentication. Only authenticated users can view workspace analytics and order records.
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Academic project | Synthetic classroom dataset | Storytelling with Data
      </footer>
    </div>
  );
}
