import { LoaderCircle } from 'lucide-react';

export default function LoadingState({ label = 'Loading…' }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      {label}
    </p>
  );
}
