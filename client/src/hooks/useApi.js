// Loads data when the page opens or its inputs change, and cancels old requests.
import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api.js';

export default function useApi(request, dependencies) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, error: null, loading: true }));

    request(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ data: null, error: getErrorMessage(error), loading: false });
        }
      });

    return () => controller.abort();
  }, [...dependencies, version]);

  // Call after saving something, so the page shows the new data.
  const reload = useCallback(() => setVersion((number) => number + 1), []);

  return { ...state, reload };
}
