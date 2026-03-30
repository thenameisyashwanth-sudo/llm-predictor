import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; fallback?: ReactNode }

/** If R3F / WebGL fails (GPU, context lost), keep the login page usable. */
export class WebGLErrorBoundary extends Component<Props, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[WebGL]', error.message, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div
            className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-slate-950 via-sky-950/30 to-slate-950"
            aria-hidden
          />
        )
      )
    }
    return this.props.children
  }
}
