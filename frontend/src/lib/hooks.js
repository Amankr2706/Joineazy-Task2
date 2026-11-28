import { useCallback, useEffect, useState } from 'react';

export function useAsync(loader, deps = []) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });

  const run = useCallback((silent) => {
    if (!silent) setState((s) => ({ ...s, loading: true }));
    return loader().then(
      (data) => setState({ data, loading: false, error: null }),
      (err) => setState({ data: null, loading: false, error: err.message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run(false);
  }, [run]);

  return { ...state, reload: () => run(true) };
}
