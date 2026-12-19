import type { ReactNode } from 'react';

// Dashed box for "nothing here yet" messages, with an optional button.
export default function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[28px] border-[1.5px] border-dashed border-ink bg-mist/60 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-ink bg-white">
        {icon}
      </span>
      <p className="mt-4 text-lg font-extrabold">{title}</p>
      {children && <div className="mt-1 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
