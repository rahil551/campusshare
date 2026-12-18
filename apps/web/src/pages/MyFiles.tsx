import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { listMyFiles } from '../api/files';
import VisibilityChip from '../components/VisibilityChip';
import LoadError from '../components/LoadError';
import { formatDate, formatSize } from '../format';

const th = 'px-4 py-3 font-medium';
const td = 'px-4 py-3 text-gray-700';

export default function MyFiles() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['files', 'mine'],
    queryFn: listMyFiles,
  });
  const files = data ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">My files</h1>
          <p className="mt-1 text-sm text-gray-600">Everything you uploaded. Only you can see private files.</p>
        </div>
        <Link to="/upload" className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          Upload a file
        </Link>
      </div>

      <div className="mt-6">
        {isPending ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading your files">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-12 rounded-md bg-gray-200 motion-safe:animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
            You haven't uploaded anything yet.{' '}
            <Link to="/upload" className="font-medium text-blue-700 underline">Upload your first file</Link>
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th scope="col" className={th}>Title</th>
                  <th scope="col" className={th}>Course</th>
                  <th scope="col" className={th}>Visibility</th>
                  <th scope="col" className={th}>Size</th>
                  <th scope="col" className={th}>Uploaded</th>
                  <th scope="col" className={th}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {files.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-medium">
                      {f.title}
                      {f.status === 'PENDING' && (
                        <span className="ml-2 text-xs font-normal text-orange-700">Uploadingâ€¦</span>
                      )}
                    </td>
                    <td className={td}>{f.courseCode}</td>
                    <td className="px-4 py-3"><VisibilityChip visibility={f.visibility} /></td>
                    <td className={td}>{formatSize(f.sizeBytes)}</td>
                    <td className={td}>{formatDate(f.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/files/${f.id}`} className="font-medium text-blue-700 hover:underline">Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
