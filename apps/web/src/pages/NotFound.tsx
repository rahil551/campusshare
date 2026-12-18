import { Link } from 'react-router';

export default function NotFound() {
  return (
    <div className="max-w-xl py-8">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="mt-2 text-gray-600">This page or file doesn't exist, or it's private.</p>
      <Link to="/" className="mt-4 inline-block font-medium text-blue-700 hover:underline">
        Go to the Library
      </Link>
    </div>
  );
}
