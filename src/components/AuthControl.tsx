import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthControl() {
  const { user, authBusy, signOutUser } = useAuth();

  if (!user) return null;

  const userEmail = user.email || user.displayName || 'Authenticated user';
  const initial = userEmail.charAt(0).toUpperCase();

  return (
    <div className="flex shrink-0 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1">
      {user.photoURL ? (
        <img
          src={user.photoURL}
          alt={userEmail}
          referrerPolicy="no-referrer"
          className="h-6 w-6 shrink-0 rounded object-cover"
        />
      ) : (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#0F2744] text-[11px] font-bold text-white">
          {initial}
        </span>
      )}
      <span
        title={user.displayName ? `${user.displayName} (${userEmail})` : userEmail}
        className="max-w-[140px] truncate font-mono text-xs font-medium text-slate-800 sm:max-w-[210px]"
      >
        {userEmail}
      </span>
      <button
        type="button"
        onClick={() => void signOutUser()}
        disabled={authBusy}
        title="Sign out"
        aria-label="Sign out"
        className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>Sign Out</span>
      </button>
    </div>
  );
}
