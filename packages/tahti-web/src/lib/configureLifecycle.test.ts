import { describe, expect, it } from 'vitest';

import {
  canEnable,
  canSave,
  canTest,
  configureReducer,
  initialConfigureState,
  type ConfigureAction,
  type ConfigureState,
} from './configureLifecycle';

const run = (state: ConfigureState, ...actions: ConfigureAction[]) =>
  actions.reduce(configureReducer, state);

describe('configure lifecycle', () => {
  it('blocks Save until the values on screen pass the connection test', () => {
    const fresh = initialConfigureState(false);
    expect(
      canSave({ state: fresh, hasConnectionTest: true, valid: true }),
    ).toBe(false);
    const failed = run(
      fresh,
      { type: 'testStart' },
      {
        type: 'testDone',
        result: { ok: false, error: 'invalid-password' },
      },
    );
    expect(failed.test).toEqual({
      status: 'failed',
      error: 'invalid-password',
    });
    expect(
      canSave({ state: failed, hasConnectionTest: true, valid: true }),
    ).toBe(false);
    const passed = run(
      fresh,
      { type: 'testStart' },
      {
        type: 'testDone',
        result: { ok: true },
      },
    );
    expect(
      canSave({ state: passed, hasConnectionTest: true, valid: true }),
    ).toBe(true);
    expect(
      canSave({
        state: run(passed, { type: 'edit' }),
        hasConnectionTest: true,
        valid: true,
      }),
    ).toBe(false);
  });

  it('allows Save without a test when the add-on advertises none', () => {
    const fresh = initialConfigureState(false);
    expect(
      canSave({ state: fresh, hasConnectionTest: false, valid: true }),
    ).toBe(true);
    expect(
      canSave({ state: fresh, hasConnectionTest: false, valid: false }),
    ).toBe(false);
  });

  it('enables only a saved and tested configuration', () => {
    const passed = run(
      initialConfigureState(false),
      { type: 'testStart' },
      {
        type: 'testDone',
        result: { ok: true },
      },
    );
    expect(canEnable({ state: passed, hasConnectionTest: true })).toBe(false);
    const saved = run(
      passed,
      { type: 'saveStart' },
      {
        type: 'saveDone',
        ok: true,
      },
    );
    expect(saved.saved).toBe(true);
    expect(canEnable({ state: saved, hasConnectionTest: true })).toBe(true);
    expect(
      canSave({ state: saved, hasConnectionTest: true, valid: true }),
    ).toBe(false);

    const reopened = initialConfigureState(true);
    expect(canEnable({ state: reopened, hasConnectionTest: true })).toBe(false);
    expect(canEnable({ state: reopened, hasConnectionTest: false })).toBe(true);
  });

  it('keeps unsaved values when Save fails', () => {
    const state = run(
      initialConfigureState(false),
      { type: 'saveStart' },
      {
        type: 'saveDone',
        ok: false,
      },
    );
    expect(state).toEqual({
      test: { status: 'untested' },
      saving: false,
      saved: false,
    });
  });

  it('does not start a second test while one runs', () => {
    const testing = run(initialConfigureState(false), { type: 'testStart' });
    expect(canTest({ state: testing, valid: true })).toBe(false);
    expect(canTest({ state: initialConfigureState(false), valid: false })).toBe(
      false,
    );
  });
});
