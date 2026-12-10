import { RISKS } from '../../utils/hazardInfo.js';

export default function RiskBadge({ level }) {
  const { label, Icon, classes } = RISKS[level];
  return (
    <span className={`badge ${classes}`}>
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  );
}
