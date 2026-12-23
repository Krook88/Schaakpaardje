import type { ReactNode } from 'react'
import { MetStukken } from '@/board/Stuk'
import s from '@/app/over/Over.module.css'

/**
 * Een tussenkop met een schaakstuk ervoor, voor de pagina's in de stijl van /over/.
 * Eerst stond deze op zeven pagina's gekopieerd (75e review); nu op één plek.
 * `stuk` is een schaakteken (♔ wit, ♚ zwart); het scherm tekent er het eigen stuk van.
 */
export function StukKop({ stuk, children }: { stuk: string; children: ReactNode }) {
  return (
    <div className={s.kop}>
      <span aria-hidden="true" className={s.stuk}>
        <MetStukken tekst={stuk} />
      </span>
      <h2>{children}</h2>
    </div>
  )
}
