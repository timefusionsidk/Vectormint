import { Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Nav } from '@/components/Nav'
import { Footer } from '@/components/Footer'
import { ConsentBanner } from '@/components/ConsentBanner'
import Home from '@/pages/Home'
import { Contact, NotFound, Privacy, Terms } from '@/pages/Legal'
import { loadAnalytics } from '@/lib/analytics'
import { useConsent } from '@/lib/consent'
import { useTheme } from '@/lib/theme'

function ScrollToTop() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
    else document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [pathname, hash, key])
  return null
}

export default function App() {
  const [theme, toggleTheme] = useTheme()
  const consent = useConsent()
  useEffect(() => { if (consent === 'granted') loadAnalytics() }, [consent])
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <ScrollToTop />
      <Nav theme={theme} onToggleTheme={toggleTheme} />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ConsentBanner />
    </>
  )
}
