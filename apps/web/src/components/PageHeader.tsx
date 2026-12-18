import type { ReactNode } from 'react';
import { ui } from '../ui';

// Title block at the top of a screen: small line, big title, description, optional button.
export default function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className={ui.eyebrow}>{eyebrow}</p>}
        <h1 className={ui.title}>{title}</h1>
        {description && <p className={ui.lead}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
