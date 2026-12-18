'use client'

import type { Stem } from '@/audio/voice'
import { icoonBeeld, pipBeeld } from '@/ui/beelden'
import type { PipStemming } from '@/ui/Pip'
import { useStemKeuze } from './stemKeuze'
import styles from './Stal.module.css'

/**
 * Elke stem een eigen Pip, niet alleen een eigen kleur: een kind dat terugkomt moet zien
 * "welke Pip was de mijne", ook in het donker of als het kleuren slecht ziet (79e review).
 */
const STEMKEUZES: { stem: Stem; naam: string; label: string; stemming: PipStemming; toon: number }[] = [
  { stem: 'pip', naam: 'vrouw', label: 'Pip met een vrouwenstem', stemming: 'juicht', toon: 330 },
  { stem: 'berend', naam: 'man', label: 'Pip met een mannenstem', stemming: 'moedigt', toon: 205 },
]

/**
 * Het kind kiest zelf hoe Pip klinkt.
 *
 * Pip is het maatje van het kind, dus de stem hoort hier en niet alleen achter het
 * rekenslot van het ouderscherm (78e review). Het moet zonder lezen kunnen: twee grote
 * knoppen met elk een eigen Pip en een luidspreker. Eén tik kiest de stem én laat Pip in
 * die stem iets zeggen; wie het niets vindt, tikt gewoon op de andere. Er is geen fout
 * antwoord. Onderaan de stal: een stem kies je één keer, de verzameling bekijk je steeds,
 * en zo schuift er niets onder een tikkende vinger als de kaart na het laden verschijnt.
 */
export function StemKiezer() {
  const { stem: gekozenStem, aangeboden, kies } = useStemKeuze()
  if (!aangeboden) return null

  return (
    <section className="card stack" style={{ gap: 12 }}>
      <h2 id="stem-kop" style={{ fontSize: '1.05rem' }}>
        Hoe klinkt Pip?
      </h2>
      <div className={styles.stemmen} role="radiogroup" aria-labelledby="stem-kop">
        {STEMKEUZES.map(({ stem, naam, label, stemming, toon }) => {
          const gekozen = gekozenStem === stem
          return (
            <button
              key={stem}
              type="button"
              role="radio"
              aria-checked={gekozen}
              className={`${styles.stem} ${gekozen ? styles.stemGekozen : ''}`}
              style={{ '--toon': toon } as React.CSSProperties}
              aria-label={label}
              onClick={() => kies(stem)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
              <img src={pipBeeld(stemming, true)} alt="" className={styles.stemPip} draggable={false} />
              {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
              <img src={icoonBeeld('geluid')} alt="" width={28} height={28} className={styles.stemLuister} />
              {gekozen && (
                <span className={styles.stemVink} aria-hidden="true">
                  ✓
                </span>
              )}
              <span className={styles.stemNaam}>{naam}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
