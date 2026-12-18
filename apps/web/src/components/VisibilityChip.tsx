import { accessChipLabel } from '../audience';
import type { Access } from '../types';

export default function VisibilityChip({ access }: { access: Access }) {
  const isPrivate = access.visibility === 'PRIVATE';
  const isEveryone = !isPrivate && !access.audience.programme && !access.audience.yearOfStudy;
  const colours = isPrivate
    ? 'bg-gray-200 text-gray-800'
    : isEveryone
      ? 'bg-green-100 text-green-800'
      : 'bg-blue-100 text-blue-800';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colours}`}>
      {accessChipLabel(access)}
    </span>
  );
}
