// Download a file: ask for its short-lived link and open it. Used by the Library cards
// and the file page. The download also counts towards "downloads this week".
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getDownloadUrl } from './api/files';
import { useToast } from './toast';

export function useDownload(fileId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: () => getDownloadUrl(fileId),
    onSuccess: (url) => {
      if (url) window.open(url, '_blank', 'noopener');
      else toast('Downloads start working once the backend is connected.', 'info');
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
    onError: () => toast("Couldn't start the download. Try again.", 'error'),
  });
}
