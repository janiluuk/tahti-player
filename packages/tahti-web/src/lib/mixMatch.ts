import { bpmShiftPercent } from './bpm';
import {
  harmonicNeighbours,
  parseKey,
  type HarmonicRelation,
} from './musicalKey';

export type BpmLikeness = 'match' | 'near' | 'far';

export function keyRelation(
  reference: string | null | undefined,
  value: string | null | undefined,
): HarmonicRelation | null {
  const key = parseKey(value);
  if (!key) {
    return null;
  }
  const match = harmonicNeighbours(reference).find(
    (neighbour) =>
      neighbour.key.tonic === key.tonic && neighbour.key.minor === key.minor,
  );
  return match?.relation ?? null;
}

export function bpmLikeness(
  reference: number | null | undefined,
  value: number | null | undefined,
  tolerancePercent: number,
  halfDouble: boolean,
): BpmLikeness | null {
  if (!reference || !value) {
    return null;
  }
  const shift = Math.abs(
    halfDouble
      ? bpmShiftPercent(reference, value)
      : ((value - reference) / reference) * 100,
  );
  if (shift <= tolerancePercent) {
    return 'match';
  }
  return shift <= tolerancePercent * 2 ? 'near' : 'far';
}
