// Search, filters and sorting for the route list.
import { Search, RotateCcw } from 'lucide-react';
import { DISTANCE_OPTIONS } from '../../utils/format.js';

function Select({ label, name, value, onChange, options }) {
  return (
    <label className="text-xs font-semibold text-muted">
      {label}
      <select
        className="field mt-1 font-normal text-ink"
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
      >
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function FilterBar({ filters, onChange, onReset }) {
  return (
    <form
      role="search"
      aria-label="Find routes"
      onSubmit={(event) => event.preventDefault()}
      className="card mb-4 grid grid-cols-2 gap-3 p-4 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end"
    >
      <label className="text-xs font-semibold text-muted col-span-2 lg:col-span-1">
        Route name or location
        <span className="relative mt-1 block">
          <Search className="absolute top-3.5 left-3 size-4" aria-hidden="true" />
          <input
            type="search"
            className="field pl-9 font-normal text-ink"
            placeholder="e.g. lake"
            value={filters.search}
            onChange={(event) => onChange('search', event.target.value)}
          />
        </span>
      </label>
      <Select
        label="Activity"
        name="activity"
        value={filters.activity}
        onChange={onChange}
        options={[['', 'All'], ['running', 'Running'], ['cycling', 'Cycling']]}
      />
      <Select
        label="Distance"
        name="distance"
        value={filters.distance}
        onChange={onChange}
        options={[
          ['', 'Any'],
          ...Object.entries(DISTANCE_OPTIONS).map(([key, option]) => [key, option.label]),
        ]}
      />
      <Select
        label="Reported risk"
        name="risk"
        value={filters.risk}
        onChange={onChange}
        options={[['', 'Any'], ['low', 'Low'], ['unknown', 'Unknown'], ['high', 'High']]}
      />
      <Select
        label="Sort by"
        name="sort"
        value={filters.sort}
        onChange={onChange}
        options={[['', 'Name (A to Z)'], ['distance', 'Shortest first'], ['risk', 'Low risk first']]}
      />
      <button type="button" className="btn-secondary col-span-2 lg:col-span-1" onClick={onReset}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Reset
      </button>
    </form>
  );
}
