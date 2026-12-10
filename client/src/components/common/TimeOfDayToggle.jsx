import { Sun, Moon } from 'lucide-react';
import { useTimeOfDay } from '../../context/TimeOfDayContext.jsx';

const OPTIONS = [
  { value: 'day', label: 'Daytime', Icon: Sun },
  { value: 'night', label: 'Nighttime', Icon: Moon },
];

export default function TimeOfDayToggle() {
  const { timeOfDay, setTimeOfDay } = useTimeOfDay();

  return (
    <fieldset className="inline-flex rounded-md border border-control bg-white p-0.5">
      <legend className="sr-only">Time of day for reported risk</legend>
      {OPTIONS.map(({ value, label, Icon }) => (
        <label
          key={value}
          className="flex min-h-10 cursor-pointer items-center gap-2 rounded px-3 text-sm font-semibold text-muted has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-blue-600"
        >
          <input
            type="radio"
            name="timeOfDay"
            className="sr-only"
            checked={timeOfDay === value}
            onChange={() => setTimeOfDay(value)}
          />
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
