'use client'

import { useEffect, useState } from 'react'
import { setVoiceConfig, speak, stemBeschikbaar, type Stem } from '@/audio/voice'
import { STEM_PROEF } from '@/content/voice'
import { icoonBeeld, pipBeeld } from '@/ui/beelden'
import { useInstellingen, useProfielStore } from './store'
import styles from './Stal.module.css'

const STEMKEUZES: { stem: Stem; naam: string; label: string }[] = [
  { stem: 'pip', naam: 'vrouw', label: 'Pip met een vrouwenstem' },
  { stem: 'berend', naam: 'man', label: 'Pip met een mannenstem' },
]

/**
 * Het kind kiest zelf hoe Pip klinkt.
 *
 * Pip is het maatje van het kind, dus de stem hoort hier en niet alleen achter het
 * rekenslot van het ouderscherm (78e review). Het moet zonder lezen kunnen: twee grote
 * knoppen met Pip erop en een luidspreker. Eén tik kiest de stem én laat Pip in die stem
 * iets zeggen; wie het niets vindt, tikt gewoon op de andere. Er is geen fout antwoord.
 *
 * Alleen zichtbaar als de tweede stem (bijna) helemaal is ingesproken: anders wisselt
 * Pip binnen één les van stem. De keuze blijft op het apparaat, zoals elke instelling.
 */
export function StemKiezer() {
  const instellingen = useInstellingen()
  const zetInstelling = useProfielStore((s) => s.zetInstelling)
  const [klaar, setKlaar] = useState(false)

  useEffect(() => {
    let weg = false
    void stemBeschikbaar('berend').then((ja) => !weg && setKlaar(ja))
    return () => {
      weg = true
    }
  }, [])

  if (!klaar && instellingen.stem === 'pip') return null

  return (
    <section className="card stack" style={{ gap: 12 }} aria-labelledby="stem-kop">
      <h2 id="stem-kop" style={{ fontSize: '1.05rem' }}>
        Hoe klinkt Pip?
      </h2>
      <div className={styles.stemmen} role="group" aria-labelledby="stem-kop">
        {STEMKEUZES.map(({ stem, naam, label }, i) => {
          const gekozen = instellingen.stem === stem
          return (
            <button
              key={stem}
              type="button"
              className={`${styles.stem} ${gekozen ? styles.stemGekozen : ''}`}
              style={{ '--toon': i === 0 ? 330 : 205 } as React.CSSProperties}
              aria-pressed={gekozen}
              aria-label={`${label}. Tik om te horen.`}
              onClick={() => {
                zetInstelling('stem', stem)
                // Meteen zetten: de instellingen komen anders pas na de volgende render
                // bij de stem aan, en dan klonk het voorbeeld nog in de oude stem.
                setVoiceConfig({ stem })
                void speak(STEM_PROEF, true)
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
              <img src={pipBeeld('blij', true)} alt="" className={styles.stemPip} draggable={false} />
              {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
              <img src={icoonBeeld('geluid')} alt="" width={28} height={28} className={styles.stemLuister} />
              {gekozen && (
                <span className={styles.stemVink} aria-hidden="true">
                  ✓
                </span>
              )}
              <span className={styles.naam}>{naam}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
