import { Link } from 'react-router-dom'
import { LogoMark } from './Logo'
import { BRAND_URL, consentRequired } from '@/lib/config'
import { setConsent } from '@/lib/consent'

export function Footer() {
  return (
    <footer className="foot">
      <p>
        <a className="brand" href={BRAND_URL}><LogoMark /> timefusionsidk</a>
        <span>VectorMint is one of our free tools. We also build software, websites and electronics.</span>
      </p>
      <ul>
        <li><a href={`${BRAND_URL}tools`}>More free tools</a></li>
        <li><Link to="/privacy">Privacy</Link></li>
        <li><Link to="/terms">Terms</Link></li>
        <li><Link to="/contact">Contact</Link></li>
        {consentRequired && <li><button type="button" onClick={() => setConsent('unset')}>Cookie choices</button></li>}
      </ul>
    </footer>
  )
}
