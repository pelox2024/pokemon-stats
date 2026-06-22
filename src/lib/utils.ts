// Small shared helpers.

export function uid(prefix = ''): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return prefix ? `${prefix}_${rand}` : rand;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Local date string (YYYY-MM-DD) for date inputs. */
export function todayInput(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

/** Convert a date input value (YYYY-MM-DD) into an ISO timestamp. */
export function dateInputToIso(value: string): string {
  if (!value) return nowIso();
  const d = new Date(value + 'T12:00:00');
  return isNaN(d.getTime()) ? nowIso() : d.toISOString();
}

export function isoToDateInput(iso: string): string {
  if (!iso) return todayInput();
  return iso.slice(0, 10);
}

export function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function pct(value: number, digits = 0): string {
  if (!isFinite(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function clsx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Parse a free-form comma list into trimmed, de-duplicated tags. */
export function parseTags(input: string): string[] {
  return Array.from(
    new Set(
      input
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
}

export function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
