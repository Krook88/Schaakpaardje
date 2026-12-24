import { MetStukken, Stuk } from '@/board/Stuk'
import type { Onderwerp } from '@/content/schaakregels'
import s from './Schaakregels.module.css'

/** Het stuk waar een pagina over gaat, als tegel. Een teken als het over geen stuk gaat. */
export function Beeldmerk({ onderwerp, groot }: { onderwerp: Onderwerp; groot?: boolean }) {
  return (
    <span aria-hidden="true" className={`${s.merk} ${groot ? s.merkGroot : ''}`}>
      {onderwerp.stuk ? <Stuk stuk={onderwerp.stuk} kleur="w" maat="82%" /> : <span className={s.teken}><MetStukken tekst={onderwerp.teken ?? ''} /></span>}
    </span>
  )
}
