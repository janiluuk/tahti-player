import { beforeAll, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

describe('batch 49 i18n leftovers', () => {
  beforeAll(async () => {
    await i18n.loadLanguages('fi_FI');
  });

  it('resolves ConfirmDialog keys in English and Finnish', async () => {
    for (const lng of ['en_US', 'fi_FI'] as const) {
      await i18n.changeLanguage(lng);
      const t = i18n.getFixedT(lng, ['web', 'studio']);
      expect(t('studio:studioSchedule.cancelConfirm').length).toBeGreaterThan(
        0,
      );
      expect(t('studio:studioUpdates.sendConfirm').length).toBeGreaterThan(0);
      expect(
        t('studio:studioBranding.removeImageConfirm').length,
      ).toBeGreaterThan(0);
      expect(
        t('studio:studioEditorProject.deleteDescription').length,
      ).toBeGreaterThan(0);
      expect(
        t('studio:studioGoLiveCredentials.rotateConfirm').length,
      ).toBeGreaterThan(0);
      expect(t('studio:studioDistributionSubmit.title').length).toBeGreaterThan(
        0,
      );
      expect(
        t('studio:releaseSmartLinks.removeDescription').length,
      ).toBeGreaterThan(0);
      expect(
        t('studio:studioCollectionEdit.removeBackdropDescription').length,
      ).toBeGreaterThan(0);
      expect(
        t('studio:masteringPanel.removeDescription').length,
      ).toBeGreaterThan(0);
      expect(t('admin:adminNews.deleteDescription').length).toBeGreaterThan(0);
      expect(
        t('admin:adminStorage.deleteBulkTitle', { count: 2 }).length,
      ).toBeGreaterThan(0);
      expect(t('admin:adminAddons.disableConfirm').length).toBeGreaterThan(0);
      expect(
        t('admin:governanceConfirm.publishReportTitle', { year: 2026 }),
      ).toMatch(/2026/);
      expect(t('actions.remove').length).toBeGreaterThan(0);
    }
    await i18n.changeLanguage('en_US');
  });
});
