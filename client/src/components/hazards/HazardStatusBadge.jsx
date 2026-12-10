import { STATUSES } from '../../utils/hazardInfo.js';

export default function HazardStatusBadge({ status }) {
  const { label, Icon, classes } = STATUSES[status];
  return (
    <span className={`badge ${classes}`}>
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  );
}
