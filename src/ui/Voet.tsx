import Link from 'next/link'
import styles from './Voet.module.css'

/**
 * De voet onder de pagina's voor ouders: wie maakt dit, wat gebeurt er met de gegevens,
 * en hoe bereik je de maker. Gevraagd door Kaj (december 2026) om vertrouwen bij ouders.
 *
 * Alleen op de inhoudspagina's, niet in de lessen, spellen en de kaart: een kind van
 * vier tikt anders zo de app uit. Geen 'use client', zodat hij in de gebouwde HTML staat.
 */
export const VOET_LINKS: { pad: string; naam: string }[] = [
  { pad: '/over-schaakmaatje/', naam: 'Over Schaakmaatje' },
  { pad: '/over/', naam: 'Voor ouders' },
  { pad: '/privacy/', naam: 'Privacy' },
  { pad: '/contact/', naam: 'Contact' },
]

export function Voet() {
  return (
    <footer className={styles.voet}>
      <nav aria-label="Over deze site">
        <ul className={styles.links}>
          {VOET_LINKS.map((l) => (
            <li key={l.pad}>
              <Link href={l.pad}>{l.naam}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className={styles.belofte}>Gratis. Geen reclame, geen account. Wat je kind doet, blijft op dit apparaat.</p>
    </footer>
  )
}
