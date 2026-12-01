import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
// Inter variable font with optical sizes: large text automatically uses the tighter "display"
// letter shapes, small text the more open ones. Bundled with the app (no request to Google Fonts).
import '@fontsource-variable/inter/opsz.css'
// Plus Jakarta Sans: the display font for headings and big numbers (also bundled, no Google request).
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './index.css'
import ThemeProvider from './theme/ThemeProvider.jsx'

// TanStack Query fetches data, caches it in the browser and retries failed requests.
// staleTime: how long a result counts as fresh before it is fetched again in the background.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: 1, refetchOnWindowFocus: false },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {/* BrowserRouter: lets each page have its own address, e.g. /treatments */}
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
