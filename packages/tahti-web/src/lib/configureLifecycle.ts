/**
 * Host-rendered Configure lifecycle for add-ons (docs/DECISIONS.md,
 * 2026-10-05): settings → test → save, then enable. When an add-on
 * advertises a connection test, Save waits for a passing test of the values
 * on screen, and Enable waits for a saved, tested configuration.
 */

export type ConnectionTestResult = { ok: true } | { ok: false; error: string };

export type ConfigureTestState =
  | { status: 'untested' }
  | { status: 'testing' }
  | { status: 'passed' }
  | { status: 'failed'; error: string };

export type ConfigureState = {
  test: ConfigureTestState;
  saving: boolean;
  /** The values on screen are the saved ones. */
  saved: boolean;
};

export type ConfigureAction =
  | { type: 'edit' }
  | { type: 'testStart' }
  | { type: 'testDone'; result: ConnectionTestResult }
  | { type: 'saveStart' }
  | { type: 'saveDone'; ok: boolean };

export function initialConfigureState(saved: boolean): ConfigureState {
  return { test: { status: 'untested' }, saving: false, saved };
}

export function configureReducer(
  state: ConfigureState,
  action: ConfigureAction,
): ConfigureState {
  switch (action.type) {
    case 'edit':
      return { ...state, test: { status: 'untested' }, saved: false };
    case 'testStart':
      return { ...state, test: { status: 'testing' } };
    case 'testDone':
      return {
        ...state,
        test: action.result.ok
          ? { status: 'passed' }
          : { status: 'failed', error: action.result.error },
      };
    case 'saveStart':
      return { ...state, saving: true };
    case 'saveDone':
      return { ...state, saving: false, saved: state.saved || action.ok };
  }
}

type Gate = {
  state: ConfigureState;
  hasConnectionTest: boolean;
  valid: boolean;
};

export function canTest({ state, valid }: Omit<Gate, 'hasConnectionTest'>) {
  return valid && state.test.status !== 'testing' && !state.saving;
}

export function canSave({ state, hasConnectionTest, valid }: Gate): boolean {
  if (!valid || state.saving || state.saved) {
    return false;
  }
  return !hasConnectionTest || state.test.status === 'passed';
}

export function canEnable({
  state,
  hasConnectionTest,
}: Omit<Gate, 'valid'>): boolean {
  if (!state.saved || state.saving) {
    return false;
  }
  return !hasConnectionTest || state.test.status === 'passed';
}
