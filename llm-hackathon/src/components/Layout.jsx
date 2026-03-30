import { useGsapRouteFade } from '@/hooks/useGsapRouteFade'
import { useAuth } from '@/contexts/AuthContext'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

const linkBase =
  'rounded-lg px-4 py-2 text-sm font-medium transition-colors border border-transparent'
const inactive = 'text-slate-400 hover:text-white hover:bg-slate-800/80'
const active = 'bg-sky-600/90 text-white border-sky-500/50 shadow-lg shadow-sky-900/30'

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const mainRef = useGsapRouteFade()

  async function onSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold tracking-tight text-white">
              Adaptive LLM Eval
            </span>
            <span
              className="hidden max-w-xl truncate rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-400 sm:inline"
              title="We surface uncertainty, reasons, and failure modes — not only a winner."
            >
              Mistral A/B · Groq judge · contested + explainability
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `${linkBase} ${isActive ? active : inactive}`}
            >
              Chat
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `${linkBase} ${isActive ? active : inactive}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/ground-truth"
              className={({ isActive }) => `${linkBase} ${isActive ? active : inactive}`}
            >
              Ground Truth
            </NavLink>
            {user?.email ? (
              <span className="hidden max-w-[10rem] truncate text-xs text-slate-500 sm:inline" title={user.email}>
                {user.email}
              </span>
            ) : null}
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Sign out
            </button>
          </nav>
        </div>
      </header>
      <main
        ref={mainRef}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6"
      >
        <Outlet />
      </main>
    </div>
  )
}
