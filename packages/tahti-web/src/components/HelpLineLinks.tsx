import { Link } from '@tanstack/react-router';

const IN_APP_PATH = /(?<![\w.:/<-])(\/[a-z][a-z0-9/-]*[a-z0-9])(?![\w$])/g;

/** A help line with its static in-app paths (`/what-is-it`, `/settings`)
 * turned into links; `$param` paths stay text. */
export function HelpLineLinks({ text }: { text: string }) {
  const parts: Array<string | { path: string }> = [];
  let last = 0;
  for (const match of text.matchAll(IN_APP_PATH)) {
    const index = match.index ?? 0;
    const path = match[1]!;
    if (
      text[index + path.length] === '/' ||
      text[index + path.length] === '$'
    ) {
      continue;
    }
    parts.push(text.slice(last, index), { path });
    last = index + path.length;
  }
  if (parts.length === 0) {
    return <>{text}</>;
  }
  parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          part
        ) : (
          <Link
            key={index}
            to={part.path}
            data-testid="help-line-link"
            className="text-primary-strong font-medium underline underline-offset-2 hover:no-underline"
          >
            {part.path}
          </Link>
        ),
      )}
    </>
  );
}
