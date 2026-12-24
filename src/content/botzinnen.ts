import { BOTS, type Bot } from '@/engine/bots'

/**
 * Wat Pip zegt als een partij tegen een bot begint.
 *
 * Eerst plakte het partijscherm deze zin zelf in elkaar. Dan kent het inspreekscript hem
 * niet, en klonk elke partij als eerste de robotstem van het apparaat (december 2026).
 * Het scherm en het script halen hem nu allebei hier.
 */
export const botBegroeting = (bot: Pick<Bot, 'naam' | 'tagline'>) => `Je speelt tegen ${bot.naam}. ${bot.tagline}`

export const BOT_ZINNEN: readonly string[] = BOTS.map(botBegroeting)
