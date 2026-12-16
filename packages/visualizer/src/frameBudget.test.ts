import { describe, expect, it } from 'vitest';

import { createFrameBudget } from './frameBudget';

describe('createFrameBudget', () => {
  it('draws every frame with no cap while moving', () => {
    const budget = createFrameBudget({
      still: () => false,
      maxFps: () => undefined,
    });
    expect(budget.shouldDraw(0)).toBe(true);
    expect(budget.shouldDraw(16)).toBe(true);
  });

  it('skips frames closer together than the cap', () => {
    const budget = createFrameBudget({ still: () => false, maxFps: () => 30 });
    expect(budget.shouldDraw(0)).toBe(true);
    expect(budget.shouldDraw(16)).toBe(false);
    expect(budget.shouldDraw(33)).toBe(true);
  });

  it('holds one frame while still and resumes when moving again', () => {
    let still = true;
    const budget = createFrameBudget({
      still: () => still,
      maxFps: () => undefined,
    });
    expect(budget.shouldDraw(0)).toBe(true);
    budget.drew();
    expect(budget.shouldDraw(100)).toBe(false);
    expect(budget.shouldDraw(200)).toBe(false);
    still = false;
    expect(budget.shouldDraw(300)).toBe(true);
  });

  it('keeps drawing while still until a complete frame lands', () => {
    const budget = createFrameBudget({
      still: () => true,
      maxFps: () => undefined,
    });
    expect(budget.shouldDraw(0)).toBe(true);
    expect(budget.shouldDraw(16)).toBe(true);
  });

  it('redraws the held frame after invalidate', () => {
    const budget = createFrameBudget({
      still: () => true,
      maxFps: () => undefined,
    });
    budget.shouldDraw(0);
    budget.drew();
    budget.invalidate();
    expect(budget.shouldDraw(50)).toBe(true);
  });

  it('reports held only while the still frame stands', () => {
    let still = true;
    const budget = createFrameBudget({
      still: () => still,
      maxFps: () => undefined,
    });
    expect(budget.held()).toBe(false);
    budget.shouldDraw(0);
    budget.drew();
    expect(budget.held()).toBe(true);
    budget.invalidate();
    expect(budget.held()).toBe(false);
    budget.shouldDraw(10);
    budget.drew();
    still = false;
    expect(budget.held()).toBe(false);
  });
});
