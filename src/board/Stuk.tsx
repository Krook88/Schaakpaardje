import { useId, type CSSProperties } from 'react'
import type { Color, PieceType } from '@/engine/board'
import { knipStukken, STUKKLEUR, STUKVORM, VOETLIJN } from './pieces'

/**
 * Eén getekend schaakstuk. Vult de breedte van zijn vak, of `maat` als die er is.
 * Altijd decoratief: de naam van het stuk staat in het aria-label eromheen.
 */
export function Stuk({ stuk, kleur, maat, style }: { stuk: PieceType; kleur: Color; maat?: number | string; style?: CSSProperties }) {
  // Zonder leestekens: een id van React past anders niet in url(#...).
  const id = `stuk${useId().replace(/\W/g, '')}`
  const { omtrek, lijnen, oog } = STUKVORM[stuk]
  const k = STUKKLEUR[kleur]
  return (
    <svg
      viewBox="2 0 96 98"
      width={maat ?? '100%'}
      height={maat ?? '100%'}
      aria-hidden="true"
      focusable="false"
      data-stuk={kleur + stuk}
      style={{ display: 'block', ...style }}
    >
      <clipPath id={id}>
        <path d={omtrek} />
      </clipPath>
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d={omtrek} fill="#fff8ec" stroke="#fff8ec" strokeWidth="13" />
        <path d={omtrek} fill={k.rand} stroke={k.rand} strokeWidth="7" />
        <path d={omtrek} fill={k.vlak} />
        <path clipPath={`url(#${id})`} d="M58 0H100V100H64C60 84 57 70 58 50Z" fill={k.schaduw} />
        <path d={VOETLIJN + lijnen} fill="none" stroke={k.lijn} strokeWidth="3" />
        {oog && <circle cx={oog[0]} cy={oog[1]} r="3.6" fill={k.lijn} />}
      </g>
    </svg>
  )
}

/** Tekst waarin een schaakteken (♗, ♟️) het eigen getekende stuk wordt, op letterhoogte. */
export function MetStukken({ tekst }: { tekst: string }) {
  return (
    <>
      {knipStukken(tekst).map((deel, i) =>
        typeof deel === 'string' ? (
          deel
        ) : (
          <Stuk key={i} {...deel} maat="1.2em" style={{ display: 'inline-block', verticalAlign: '-0.25em' }} />
        ),
      )}
    </>
  )
}
