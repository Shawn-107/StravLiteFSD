// Community verification of someone else's report.
import { Eye, Check } from 'lucide-react';

export default function ConfirmButtons({ disabled, onCheck }) {
  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        disabled={disabled}
        onClick={() => onCheck('still_there')}
      >
        <Eye className="size-4" aria-hidden="true" />
        Still There
      </button>
      <button
        type="button"
        className="btn-secondary"
        disabled={disabled}
        onClick={() => onCheck('cleared')}
      >
        <Check className="size-4" aria-hidden="true" />
        Cleared
      </button>
    </>
  );
}
