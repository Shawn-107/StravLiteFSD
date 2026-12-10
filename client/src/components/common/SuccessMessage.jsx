import { CircleCheck } from 'lucide-react';

// Always on the page so screen readers hear new messages.
export default function SuccessMessage({ message }) {
  return (
    <div role="status">
      {message && (
        <p className="mb-4 flex items-center gap-3 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-900">
          <CircleCheck className="size-5 shrink-0" aria-hidden="true" />
          {message}
        </p>
      )}
    </div>
  );
}
