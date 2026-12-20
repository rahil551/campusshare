import { Link } from 'react-router';
import type { CrunchItem } from '../types';
import { formatSize } from '../format';
import { docTypeLabel, fileKind, subjectTone } from '../styles';
import { isPastPaper } from '../api/files';
import { isRestricted, ordinal } from '../audience';
import { useDownload } from '../download';
import { ui } from '../ui';
import ReviseButton from './ReviseButton';
import VisibilityChip from './VisibilityChip';
import { DownloadIcon, FireIcon } from './icons';

type CardFile = Pick<
  CrunchItem,
  | 'id'
  | 'title'
  | 'subject'
  | 'courseCode'
  | 'year'
  | 'docType'
  | 'ownerName'
  | 'sizeBytes'
  | 'originalName'
  | 'visibility'
  | 'audience'
  | 'downloads'
>;

// One file in the Library grid: coloured subject strip, details, downloads this week,
// and Download / Revise buttons. The title link stretches over the whole card, so the
// card opens the file wherever you click, except on the buttons.
// `preview` draws it without the link or working buttons (the Upload page's preview).
export default function LibraryCard({ file, preview = false }: { file: CardFile; preview?: boolean }) {
  const tone = subjectTone(file.subject);
  const download = useDownload(file.id);

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white transition-[transform,box-shadow] duration-300 ease-out-expo has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-lift motion-reduce:transition-none motion-reduce:has-[a:hover]:translate-y-0">
      <div className={`flex items-center justify-between gap-3 border-b-[1.5px] border-ink px-4 py-3 ${tone.bg} ${tone.text}`}>
        <span className={`truncate rounded-full px-2.5 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>
          {file.subject}
        </span>
        <span className="text-xs font-extrabold tracking-wider">{fileKind(file)}</span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-[13px] font-bold text-muted">
            {preview ? (
              file.courseCode
            ) : (
              <Link
                to={`/courses/${file.courseCode}`}
                aria-label={`Course page for ${file.courseCode}`}
                className={`relative z-10 rounded underline decoration-[1.5px] underline-offset-2 hover:text-ink ${ui.focus}`}
              >
                {file.courseCode}
              </Link>
            )}{' '}
            · {file.year >= 1 && file.year <= 5 ? `${ordinal(file.year)} year` : file.year}
          </p>
          {/* Past papers get a filled tag so they stand out while scrolling; "Other" gets none. */}
          {file.docType !== 'OTHER' && (
            <span
              className={`rounded-full border-[1.5px] border-ink px-2 py-px text-[11px] font-bold ${
                isPastPaper(file) ? 'bg-ink text-white' : 'bg-white text-ink'
              }`}
            >
              {docTypeLabel(file.docType)}
            </span>
          )}
        </div>
        <h2 className="mt-1 text-lg leading-snug font-extrabold wrap-anywhere">
          {preview ? (
            file.title
          ) : (
            <Link to={`/files/${file.id}`} className={`rounded after:absolute after:inset-0 after:content-[''] ${ui.focus}`}>
              {file.title}
            </Link>
          )}
        </h2>
        {(preview || file.visibility === 'FACULTY' || isRestricted(file.audience)) && (
          <p className="mt-2">
            <VisibilityChip access={file} />
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[13px]">
          <p className="min-w-0 truncate text-muted">
            {file.ownerName}
            {file.sizeBytes > 0 && ` · ${formatSize(file.sizeBytes)}`}
          </p>
          {file.downloads > 0 && (
            <p className="flex shrink-0 items-center gap-1 font-bold text-pink-ink tabular-nums">
              <FireIcon className="h-4 w-4" />
              {file.downloads} this week
            </p>
          )}
        </div>

        <div className="relative z-10 mt-3 flex flex-wrap gap-2 border-t-[1.5px] border-mist pt-3" inert={preview}>
          <button
            type="button"
            onClick={() => download.mutate()}
            disabled={download.isPending}
            aria-label={`Download ${file.title}`}
            className={`${ui.buttonSmall} bg-ink text-white hover:bg-ink/85`}
          >
            <DownloadIcon className="h-4 w-4" />
            Download
          </button>
          <ReviseButton file={file} small />
        </div>
      </div>
    </article>
  );
}
