import { useEffect } from 'react';

export default function PageHeader({ title, description, children }) {
  useEffect(() => {
    document.title = `${title} · StravLite`;
  }, [title]);

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
