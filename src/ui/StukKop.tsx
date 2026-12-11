import type { ReactNode } from 'react'
import s from '@/app/over/Over.module.css'

/**
 * Een tussenkop met een schaakstuk ervoor, voor de pagina's in de stijl van /over/.
 * Eerst stond deze op zeven pagina's gekopieerd (75e review); nu op één plek.
 */

/** Tekstvariant van een schaakstuk, zodat iOS er geen emoji van maakt. */
export const T = '︎'

export function StukKop({ stuk, children }: { stuk: string; children: ReactNode }) {
  return (
    <div className={s.kop}>
      <span aria-hidden="true" className={s.stuk}>
        {stuk}
        {T}
      </span>
      <h2>{children}</h2>
    </div>
  )
}
