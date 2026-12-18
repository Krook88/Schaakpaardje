'use client'

import { useEffect, useState } from 'react'
import { STEMMEN, heeftOpname, setVoiceConfig, speak, stemBeschikbaar, type Stem } from '@/audio/voice'
import { STEM_PROEF } from '@/content/voice'
import { useInstellingen, useProfiel, useProfielStore } from './store'

/**
 * De stem kiezen, voor de stal (het kind) en het ouderscherm (de ouder). Op één plek, zodat
 * een reparatie niet op één scherm blijft hangen (79e review).
 *
 * `aangeboden`: alleen als elke andere stem (bijna) helemaal is ingesproken én het
 * voorbeeld in elke stem bestaat. Anders hoort een kind dat "man" kiest de vrouwenstem,
 * precies de verwarring die de keuze moet voorkomen. Een stem die al gekozen is, blijft
 * te zien, zodat je er altijd weer vanaf kunt.
 *
 * Zonder profiel valt er niets te bewaren; dan ook niets omzetten, anders klinkt een
 * stem die nergens staat.
 */
export function useStemKeuze() {
  const instellingen = useInstellingen()
  const profiel = useProfiel()
  const zetInstelling = useProfielStore((s) => s.zetInstelling)
  const [klaar, setKlaar] = useState(false)

  useEffect(() => {
    let weg = false
    const anderen = STEMMEN.filter((s) => s !== 'pip')
    void Promise.all([
      ...anderen.map(stemBeschikbaar),
      ...STEMMEN.map((s) => heeftOpname(s, STEM_PROEF)),
    ]).then((uitkomsten) => !weg && setKlaar(uitkomsten.every(Boolean)))
    return () => {
      weg = true
    }
  }, [])

  return {
    stem: instellingen.stem,
    aangeboden: !!profiel && (klaar || instellingen.stem !== 'pip'),
    kies(stem: Stem) {
      if (!profiel) return
      zetInstelling('stem', stem)
      // Meteen zetten: de instellingen komen anders pas na de volgende render bij de stem
      // aan, en dan klonk het voorbeeld nog in de oude stem.
      setVoiceConfig({ stem })
      void speak(STEM_PROEF, true)
    },
  }
}
