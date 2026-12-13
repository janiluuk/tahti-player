import { useUiLabels } from '../UiLabels/UiLabels';

/** Tells screen reader users a link opens a new tab; sighted users get the
 * browser's own cue or an external-link icon. */
export function NewTabHint() {
  const { opensInNewTab } = useUiLabels();
  return <span className="sr-only"> {opensInNewTab}</span>;
}
