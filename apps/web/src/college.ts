import { useQuery } from '@tanstack/react-query';
import { getMe } from './api/me';

// The signed-in student's college, for sentences like "Everyone at Example University".
// Every screen inside the layout already has the profile loaded, so this is instant there.
export function useCollegeName(): string {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  return me.data?.college.shortName ?? 'your college';
}
