// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GeneralPanel } from './GeneralPanel';

describe('GeneralPanel', () => {
  afterEach(cleanup);

  it('no longer holds the full-screen player animation setting', () => {
    render(<GeneralPanel />);
    expect(screen.queryByText(/Full-screen title change/)).toBeNull();
  });
});
