export default function EmptyState({ title, children }) {
  return (
    <div className="card p-8 text-center">
      <h2 className="font-bold">{title}</h2>
      <div className="mt-2 text-sm text-muted">{children}</div>
    </div>
  );
}
