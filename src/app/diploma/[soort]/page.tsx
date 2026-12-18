import { notFound } from 'next/navigation'
import { DiplomaScherm } from '@/diploma/DiplomaScherm'
import { WereldDiplomaScherm } from '@/diploma/WereldDiplomaScherm'
import { DIPLOMAS, WERELD_DIPLOMA, wereldUitSlug, type DiplomaSoort } from '@/content/diplomas'
import { WERELDEN } from '@/content'

/* Een scherm van de app zelf: zonder profiel valt er niets te lezen, dus noindex. */
export const metadata = { title: 'Diploma', robots: { index: false, follow: true } }

/** De drie hoefijzers, en sinds fase 2 (december 2026) een diploma per wereld. */
export function generateStaticParams() {
  return [
    ...DIPLOMAS.map((d) => ({ soort: d.soort })),
    ...WERELDEN.map((w) => ({ soort: `${WERELD_DIPLOMA}${w.id}` })),
  ]
}

export default async function DiplomaPagina({ params }: { params: Promise<{ soort: string }> }) {
  const { soort } = await params
  const wereldId = wereldUitSlug(soort)
  if (wereldId) {
    if (!WERELDEN.some((w) => w.id === wereldId)) notFound()
    return <WereldDiplomaScherm wereldId={wereldId} />
  }
  if (!DIPLOMAS.some((d) => d.soort === soort)) notFound()
  return <DiplomaScherm soort={soort as DiplomaSoort} />
}
