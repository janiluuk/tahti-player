import { render, screen } from '@testing-library/react';
import { domMax } from 'motion/react';

import { loadMotionFeatures, MotionProvider } from './MotionProvider';

describe('MotionProvider', () => {
  it('renders its children', () => {
    render(
      <MotionProvider features={domMax}>
        <p>inside</p>
      </MotionProvider>,
    );
    expect(screen.getByText('inside')).toBeInTheDocument();
  });

  it('renders children before the async feature bundle resolves', () => {
    render(
      <MotionProvider features={() => new Promise(() => {})}>
        <p>early</p>
      </MotionProvider>,
    );
    expect(screen.getByText('early')).toBeInTheDocument();
  });

  it('loads the domMax bundle, including layout animation support', async () => {
    const bundle = await loadMotionFeatures();
    expect(bundle).toHaveProperty('animation');
    expect(bundle).toHaveProperty('layout');
    expect(bundle).toHaveProperty('drag');
  });
});
