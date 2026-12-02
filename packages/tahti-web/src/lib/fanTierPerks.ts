import { i18n } from '@tahti-player/i18n';

/**
 * Friendly labels for the structured perk codes an artist can pick on a fan
 * tier. `FanTier.perks` is free text, so anything not listed here is an
 * artist's own custom perk and is shown as typed.
 */
export const FAN_TIER_PERK_LABELS = {
  get FAN_CHAT() {
    return i18n.t('web:fanTierPerks.fanChat');
  },
  get FAN_NEWSLETTER() {
    return i18n.t('web:fanTierPerks.fanNewsletter');
  },
  get EARLY_ACCESS() {
    return i18n.t('web:fanTierPerks.earlyAccess');
  },
  get FLAC() {
    return i18n.t('web:fanTierPerks.flac');
  },
  get EXCLUSIVE_CONTENT() {
    return i18n.t('web:fanTierPerks.exclusiveContent');
  },
};

export function humanizeFanTierPerk(perk: string): string {
  return Object.hasOwn(FAN_TIER_PERK_LABELS, perk)
    ? FAN_TIER_PERK_LABELS[perk as keyof typeof FAN_TIER_PERK_LABELS]
    : perk;
}
