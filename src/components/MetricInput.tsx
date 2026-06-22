import type { CustomMetric, MetricValue } from '../types';
import { Segmented } from './inputs';

// Renders the right input control for a custom metric's type.
export function MetricInput({
  metric,
  value,
  onChange,
}: {
  metric: CustomMetric;
  value: MetricValue | undefined;
  onChange: (v: MetricValue) => void;
}) {
  if (metric.type === 'boolean') {
    return (
      <Segmented
        options={[
          { value: 'yes', label: 'Oui' },
          { value: 'no', label: 'Non' },
        ]}
        value={value === true ? 'yes' : value === false ? 'no' : null}
        onChange={(v) => onChange(v === 'yes')}
      />
    );
  }
  if (metric.type === 'tristate') {
    return (
      <Segmented
        options={[
          { value: 'yes', label: 'Oui' },
          { value: 'partial', label: 'Partiel' },
          { value: 'no', label: 'Non' },
          { value: 'unknown', label: '?' },
        ]}
        value={(value as string) ?? null}
        onChange={(v) => onChange(v)}
      />
    );
  }
  if (metric.type === 'number') {
    return (
      <input
        type="number"
        value={value == null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
    );
  }
  if (metric.type === 'select') {
    return (
      <select value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">—</option>
        {(metric.options ?? []).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  // text
  return (
    <input
      type="text"
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
    />
  );
}
