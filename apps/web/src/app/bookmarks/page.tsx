import { redirect } from 'next/navigation';

/** Legacy reader URL retained for bookmarks shared before /saved became canonical. */
export default function BookmarksRedirectPage() {
  redirect('/saved');
}
