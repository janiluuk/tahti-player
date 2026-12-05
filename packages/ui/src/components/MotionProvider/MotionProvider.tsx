import { LazyMotion, type FeatureBundle } from 'motion/react';
import { ReactNode } from 'react';

export type MotionFeatures = FeatureBundle | (() => Promise<FeatureBundle>);

export const loadMotionFeatures = () =>
  import('./domMaxFeatures').then((mod) => mod.default);

export type MotionProviderProps = {
  children: ReactNode;
  features?: MotionFeatures;
};

export const MotionProvider = ({
  children,
  features = loadMotionFeatures,
}: MotionProviderProps) => (
  <LazyMotion features={features} strict={false}>
    {children}
  </LazyMotion>
);
