import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorBoundary } from 'react-error-boundary'
import 'react-loading-skeleton/dist/skeleton.css'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { AppCrashFallback } from './components/AppCrashFallback.tsx'
import { ACCOUNTS_DEV_PREFIX } from './lib/session.ts'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

const root = createRoot(document.getElementById('root')!)

// Local development only: the local copy of the sign-in page (security audit
// F6-04). The real sign-in page never sends anyone back to localhost, so in dev
// "Sign in" opens this page instead (src/lib/session.ts, loginUrl). It signs in
// through the dev server's /accounts-api proxy, which stores the accounts
// cookie for localhost. `import.meta.env.DEV` is false in a build, so the build
// drops this branch and never contains the page.
if (import.meta.env.DEV && window.location.pathname === '/dev-sign-in') {
  import('@empoweredvote/ev-ui/dev-sign-in').then(({ DevSignIn }) => {
    root.render(<DevSignIn apiBase={ACCOUNTS_DEV_PREFIX} />)
  })
} else root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ErrorBoundary FallbackComponent={AppCrashFallback}>
            <App />
          </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
