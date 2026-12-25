import { Link } from 'react-router-dom'
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import { LogoMark } from './Logo'
import { BRAND_URL } from '@/lib/config'
import { useSound } from '@/lib/sound'
import type { Theme } from '@/lib/theme'

export function Nav({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const [sound, toggleSound] = useSound()
  return (
    <header className="top">
      <a className="brand" href={BRAND_URL}><LogoMark /> timefusionsidk</a>
      <nav aria-label="Main">
        <Link to="/#how">How it works</Link>
        <a href={`${BRAND_URL}tools`}>More free tools</a>
      </nav>
      <div className="top-tools">
        <button type="button" className="btn icon" onClick={toggleSound} aria-pressed={sound} aria-label="Zip sound">
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
        <button type="button" className="btn icon" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </header>
  )
}
