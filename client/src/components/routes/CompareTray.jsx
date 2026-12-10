// A bar on Home showing how many routes are picked for comparison.
import { Link } from 'react-router';
import { useCompare } from '../../context/CompareContext.jsx';

export default function CompareTray() {
  const { selected, clear } = useCompare();
  if (selected.length === 0) return null;

  return (
    <aside
      aria-label="Comparison selection"
      className="card sticky bottom-18 z-10 mt-4 flex flex-wrap items-center gap-3 p-3 md:bottom-4"
    >
      <p role="status" className="flex-1 text-sm font-semibold">
        {selected.length} of 2 routes selected
        {selected.length === 1 && '. Pick one more.'}
      </p>
      <button type="button" className="btn-secondary" onClick={clear}>
        Clear
      </button>
      {selected.length === 2 && (
        <Link to="/compare" className="btn-primary">
          Compare routes
        </Link>
      )}
    </aside>
  );
}
