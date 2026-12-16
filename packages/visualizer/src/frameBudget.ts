export interface FrameBudget {
  shouldDraw(now: number): boolean;
  drew(): void;
  invalidate(): void;
  /** The still frame is drawn and nothing will change until `invalidate`,
   * or until `still` turns false: a loop can stop requesting frames. */
  held(): boolean;
}

export interface FrameBudgetOptions {
  still: () => boolean;
  maxFps: () => number | undefined;
}

export function createFrameBudget({
  still,
  maxFps,
}: FrameBudgetOptions): FrameBudget {
  let lastDraw = -Infinity;
  let held = false;
  return {
    shouldDraw(now) {
      if (still()) {
        if (held) {
          return false;
        }
      } else {
        held = false;
      }
      const fps = maxFps();
      if (fps && now - lastDraw < 1000 / fps - 1) {
        return false;
      }
      lastDraw = now;
      return true;
    },
    drew() {
      if (still()) {
        held = true;
      }
    },
    invalidate() {
      held = false;
    },
    held() {
      return held && still();
    },
  };
}
