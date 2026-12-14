export type LegalTerm = { term: string; body: string };

export function LegalTermList({ entries }: { entries: LegalTerm[] }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {entries.map((entry) => (
        <div key={entry.term} className="flex flex-col gap-0.5">
          <dt className="text-foreground text-xs font-semibold">
            {entry.term}
          </dt>
          <dd className="text-foreground-secondary">{entry.body}</dd>
        </div>
      ))}
    </dl>
  );
}
