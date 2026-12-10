import { Scale, Check } from 'lucide-react';
import { useCompare } from '../../context/CompareContext.jsx';

export default function CompareToggleButton({ routeId, routeName }) {
  const { selected, toggle } = useCompare();
  const chosen = selected.includes(routeId);
  const full = !chosen && selected.length >= 2;
  const Icon = chosen ? Check : Scale;

  return (
    <button
      type="button"
      className={`btn-secondary ${chosen ? 'border-action text-action' : ''}`}
      aria-pressed={chosen}
      disabled={full}
      title={full ? 'Two routes are already selected' : 'Add to comparison'}
      onClick={() => toggle(routeId)}
    >
      <Icon className="size-4" aria-hidden="true" />
      {chosen ? 'Selected' : 'Compare'}
      <span className="sr-only">: {routeName}</span>
    </button>
  );
}
