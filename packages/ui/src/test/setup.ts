import '@testing-library/jest-dom';

import { MotionGlobalConfig } from 'motion/react';

import { SKIP_ENTER_MOTION_ATTRIBUTE } from '../hooks/useSkipEnterMotion';
import { setupDomMocks } from './domMocks';

process.env.TZ = 'UTC';

setupDomMocks();
document.documentElement.setAttribute(SKIP_ENTER_MOTION_ATTRIBUTE, '');

MotionGlobalConfig.skipAnimations = true;
MotionGlobalConfig.instantAnimations = true;

vi.mock('motion/react', async (importOriginal) => {
  const mod = await importOriginal<typeof import('motion/react')>();
  const mockMod = await import('./mockFramerMotion');
  const factory = mockMod.createFramerMotionMock;
  return factory(mod);
});
