import Link from 'next/link'
import { makerKlaar } from '@/content/maker'
import styles from './Voet.module.css'

/**
 * De voet onder de pagina's voor ouders: wie maakt dit, wat gebeurt er met de gegevens,
 * en hoe bereik je de maker. Gevraagd door Kaj (december 2026) om vertrouwen bij ouders.
 *
 * Alleen op de inhoudspagina's, niet in de lessen, spellen en de kaart: een kind van
 * vier tikt anders zo de app uit. Geen 'use client', zodat hij in de gebouwde HTML staat.
 *
 * "Over Schaakmaatje" staat er pas in als het verhaal van de maker er is (maker.ts).
 */
export const VOET_LINKS: { pad: string; naam: string }[] = [
  ...(makerKlaar() ? [{ pad: '/over-schaakmaatje/', naam: 'Over Schaakmaatje' }] : []),
  { pad: '/over/', naam: 'Voor ouders' },
  { pad: '/scholen/', naam: 'Scholen' },
  { pad: '/privacy/', naam: 'Privacy' },
  { pad: '/contact/', naam: 'Contact' },
]

/** De kernbelofte, op één plek: Welkom en /privacy/ gebruiken dezelfde woorden. */
export const BELOFTE = 'Naam, leeftijd en voortgang van je kind blijven op dit apparaat.'

/**
 * `breedte`: de kolombreedte van de pagina erboven, zodat de voet links gelijk begint
 * met de tekst (73e review: op desktop stond hij tot 132 px ernaast). 1004 is de kolom
 * van de ouderpagina's (Over.module.css .pagina, 1040 min tweemaal 18 px).
 * `belofte`: op de startpagina staat de belofte al twee keer, daar zonder.
 */
export function Voet({ breedte = 1004, belofte = true }: { breedte?: number; belofte?: boolean }) {
  return (
    <footer className={styles.voet} style={{ maxWidth: breedte + 36 }}>
      <nav aria-label="Over deze site">
        <ul className={styles.links}>
          {VOET_LINKS.map((l) => (
            <li key={l.pad}>
              <Link href={l.pad}>{l.naam}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {belofte && <p className={styles.belofte}>Gratis. Geen reclame, geen account. {BELOFTE}</p>}
    </footer>
  )
}
