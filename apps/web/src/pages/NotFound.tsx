import { Link } from 'react-router';
import EmptyState from '../components/EmptyState';
import { FileIcon } from '../components/icons';
import { ui } from '../ui';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl">
      <EmptyState
        icon={<FileIcon className="h-6 w-6" />}
        title="Not found"
        action={<Link to="/library" className={ui.primary}>Go to the Library</Link>}
      >
        This page or file doesn't exist, or it's private.
      </EmptyState>
    </div>
  );
}
