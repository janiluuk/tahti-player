/**
 * Shared state for the lazy mock twins. Not generated.
 *
 * The latest real modules live on globalThis. A twin function calls into the
 * registry at call time, so every module graph (tests reset modules) reaches the
 * instance that loadMockFixtures() registered last.
 */
const REGISTRY = Symbol.for('tahti-web.lazy-mock');

type Registry = Record<string, unknown>;

function registry(): Registry {
  const host = globalThis as unknown as Record<symbol, Registry | undefined>;
  host[REGISTRY] ??= {};
  return host[REGISTRY];
}

/** Records the latest real instance of a mock module and returns it. */
export function registerRealModule<T>(id: string, mod: T): T {
  registry()[id] = mod;
  return mod;
}

/** The latest real instance of a mock module, once the layer is loaded. */
export function realModule(id: string): unknown {
  return registry()[id];
}

/**
 * A twin function that calls the latest real instance. Before the layer loads it
 * throws, unless a fallback is given (for functions that are safe to call early).
 * after runs once the call returns, to re-sync mutable exports; for a promise
 * it runs when the promise settles.
 */
export function delegate(
  id: string,
  name: string,
  after?: () => void,
  fallback?: (...args: unknown[]) => unknown,
): (...args: unknown[]) => unknown {
  return (...args: unknown[]) => {
    const real = realModule(id) as Record<string, unknown> | undefined;
    if (!real) {
      if (fallback) {
        return fallback(...args);
      }
      throw new Error(
        name +
          ' needs the mock fixtures, which are not loaded (call loadMockFixtures() first)',
      );
    }
    const out = (real[name] as (...a: unknown[]) => unknown)(...args);
    after?.();
    if (after && out instanceof Promise) {
      out.then(after, after);
    }
    return out;
  };
}
