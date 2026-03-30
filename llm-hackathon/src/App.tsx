import RequireAuth from '@/components/RequireAuth'
import Layout from '@/components/Layout.jsx'
import Chat from '@/pages/Chat.jsx'
import Dashboard from '@/pages/Dashboard.jsx'
import GroundTruth from '@/pages/GroundTruth.jsx'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const Login = lazy(() => import('@/pages/Login'))

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Suspense
            fallback={
              <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 text-slate-500">
                Loading…
              </div>
            }
          >
            <Login />
          </Suspense>
        }
      />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<Chat />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="ground-truth" element={<GroundTruth />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
