import { useCallback, useState } from 'react';

// Minimal toast: a hook returning a trigger + the element to render.
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);

  const show = useCallback((text: string) => {
    setMsg(text);
    window.setTimeout(() => setMsg(null), 2400);
  }, []);

  const node = msg ? (
    <div className="toast" role="status">
      ✓ {msg}
    </div>
  ) : null;

  return { show, node };
}
