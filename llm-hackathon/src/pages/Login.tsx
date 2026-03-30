import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary'
import { LoginWebGL } from '@/components/three/LoginWebGL'
import { useAuth } from '@/contexts/AuthContext'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import gsap from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth } from '@/lib/firebase'

export default function Login() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!rootRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('.login-reveal', {
        opacity: 0,
        y: 36,
        duration: 0.85,
        stagger: 0.12,
        ease: 'power3.out',
        delay: 0.05,
      })
      gsap.from('.login-glow', {
        opacity: 0,
        scale: 0.92,
        duration: 1.1,
        ease: 'power2.out',
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    if (!loading && user) navigate('/', { replace: true })
  }, [user, loading, navigate])

  async function signInGoogle() {
    setErr(null)
    setBusy(true)
    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(auth, provider)
      navigate('/', { replace: true })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Sign-in failed'
      setErr(msg)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 text-slate-400">
        Loading…
      </div>
    )
  }

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-slate-950"
    >
      <WebGLErrorBoundary>
        <LoginWebGL />
      </WebGLErrorBoundary>

      {/* Vignette + readability over WebGL */}
      <div
        className="login-glow pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(14,165,233,0.12),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-slate-950/30 via-slate-950/55 to-slate-950"
        aria-hidden
      />

      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-4 py-12">
        <div className="login-reveal flex max-w-lg flex-col items-center gap-6 text-center">
          <h1 className="bg-gradient-to-b from-white via-slate-100 to-slate-500 bg-clip-text text-3xl font-bold tracking-tight text-transparent md:text-5xl md:leading-tight">
            Adaptive Explainable LLM
          </h1>
          <p className="text-sm leading-relaxed text-slate-400 md:text-base">
            Sign in to run evaluations: two Mistral answers, one Groq judge, structured scores and failure
            analysis.
          </p>
        </div>

        <div className="login-reveal mt-8 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={signInGoogle}
            disabled={busy}
            className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl border border-slate-600/80 bg-slate-900/90 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-8px_rgba(14,165,233,0.45)] transition hover:border-sky-500/60 hover:shadow-[0_0_48px_-6px_rgba(14,165,233,0.55)] disabled:opacity-50"
          >
            <span
              className="absolute inset-0 opacity-0 transition group-hover:opacity-100"
              style={{
                background:
                  'linear-gradient(105deg, transparent 40%, rgba(56,189,248,0.15) 50%, transparent 60%)',
              }}
            />
            <svg className="relative h-5 w-5" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="relative">{busy ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>
          {err ? <p className="text-sm text-rose-400">{err}</p> : null}
        </div>
      </div>
    </div>
  )
}
