import { Link } from 'react-router';
import type { FileItem } from '../types';
import { formatDate, formatSize } from '../format';
import VisibilityChip from './VisibilityChip';
import { isRestricted } from '../audience';

export default function FileCard({ file }: { file: FileItem }) {
  return (
    <Link
      to={`/files/${file.id}`}
      className="block h-full rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-700 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700"
    >
      <p className="text-xs font-medium text-blue-700">
        {file.courseCode} · {file.year}
      </p>
      <h2 className="mt-1 font-semibold">{file.title}</h2>
      <p className="mt-1 text-sm text-gray-600">{file.subject}</p>
      {isRestricted(file.audience) && (
        <p className="mt-2">
          <VisibilityChip access={file} />
        </p>
      )}
      <p className="mt-3 text-xs text-gray-600">
        {file.ownerName} · {formatSize(file.sizeBytes)} · {formatDate(file.createdAt)}
      </p>
    </Link>
  );
}
