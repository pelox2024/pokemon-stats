import { useState } from 'react';
import { Tag } from './ui';

// ---------------------------------------------------------------------------
// Form input helpers: segmented radio, tag input with suggestions.
// ---------------------------------------------------------------------------

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  tone,
}: {
  options: readonly { value: T; label: string }[] | readonly T[];
  value: T | undefined | null;
  onChange: (v: T) => void;
  tone?: 'good' | 'bad';
}) {
  const normalized = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o,
  );
  return (
    <div className={`segmented ${tone ?? ''}`}>
      {normalized.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'active' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function TagInput({
  tags,
  onChange,
  suggestions = [],
  placeholder = 'Add tag and press Enter',
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');

  const add = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    if (!tags.includes(t)) onChange([...tags, t]);
    setDraft('');
  };

  const remove = (t: string) => onChange(tags.filter((x) => x !== t));

  const remaining = suggestions.filter((s) => !tags.includes(s));

  return (
    <div>
      {tags.length > 0 && (
        <div className="tag-list" style={{ marginBottom: 8 }}>
          {tags.map((t) => (
            <Tag key={t} variant="primary" onRemove={() => remove(t)}>
              {t}
            </Tag>
          ))}
        </div>
      )}
      <input
        type="text"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(draft);
          }
        }}
        onBlur={() => add(draft)}
      />
      {remaining.length > 0 && (
        <div className="chip-pick">
          {remaining.slice(0, 12).map((s) => (
            <button key={s} type="button" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
