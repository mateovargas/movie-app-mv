import { imageUrl, type Provider, type WatchOptions } from '../lib/api';

const GROUPS: { key: keyof Pick<WatchOptions, 'stream' | 'ads' | 'free' | 'rent' | 'buy'>; label: string }[] = [
  { key: 'stream', label: 'Stream with a subscription' },
  { key: 'ads', label: 'Free with ads' },
  { key: 'free', label: 'Free' },
  { key: 'rent', label: 'Rent' },
  { key: 'buy', label: 'Buy' },
];

export function hasAnyOption(w: WatchOptions) {
  return GROUPS.some((g) => w[g.key].length > 0);
}

/** Every way to watch a film, grouped, with each service named and the user's own marked. */
export default function WatchProviders({ watch, mine, compact = false }: {
  watch: WatchOptions;
  mine: Set<number>;
  /** Only the free and subscription groups, for list rows. */
  compact?: boolean;
}) {
  const groups = GROUPS.filter((g) => watch[g.key].length > 0 && (!compact || ['stream', 'ads', 'free'].includes(g.key)));
  if (groups.length === 0) {
    return <p className="text-sm text-muted">{compact ? 'Not streaming anywhere' : 'Not available to watch online'} in {watch.region} right now.</p>;
  }
  return (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      {groups.map((g) => (
        <div key={g.key}>
          <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">{g.label}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {watch[g.key].map((p) => <ProviderChip key={p.id} provider={p} isMine={mine.has(p.id)} />)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ProviderChip({ provider, isMine }: { provider: Provider; isMine: boolean }) {
  return (
    <li
      className={`flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm ${
        isMine ? 'border-cyan bg-cyan/10 font-semibold text-fg' : 'border-line text-muted'
      }`}
    >
      {provider.logoPath ? (
        <img src={imageUrl(provider.logoPath, 'w92')} alt="" className="size-6 rounded-full" />
      ) : (
        <span className="size-6 rounded-full bg-raised" aria-hidden="true" />
      )}
      {provider.name}
      {isMine && <span className="text-xs font-medium text-cyan">· Yours</span>}
    </li>
  );
}
