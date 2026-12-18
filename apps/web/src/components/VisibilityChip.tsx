import type { FileItem } from '../types';

export default function VisibilityChip({ visibility }: { visibility: FileItem['visibility'] }) {
  const isPublic = visibility === 'PUBLIC';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isPublic ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-800'
      }`}
    >
      {isPublic ? 'Public' : 'Private'}
    </span>
  );
}
