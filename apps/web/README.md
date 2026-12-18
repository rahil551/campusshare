# CampusShare web app

The website students use to share notes and past papers with their college.
Built with React 19, TypeScript, Vite, React Router, TanStack Query and Tailwind CSS.

Right now the app runs on **mock data** (fake files and a fake user kept in memory),
so you can click through every screen without the backend running.
Sign in with any `@nitm.ac.in` email and any password, or press **Continue with Google**.

## How to start

You need Node.js 24 and pnpm 12 (see the setup guide).

```powershell
cd C:\Monorepo
pnpm install
pnpm --filter web dev
```

Open http://localhost:5173.

Other commands:

| Command | What it does |
| --- | --- |
| `pnpm --filter web build` | Type-checks and builds into `apps/web/dist`. No red errors means it's OK. |
| `pnpm --filter web lint` | Runs oxlint. |
| `pnpm --filter web preview` | Serves the built `dist` folder, to test the production build. |

## Folders

```
src/
  api/          Talks to the backend. Mock data lives here (mock.ts); screens never import it.
  components/   Pieces shared by screens (layout, cards, chips, error box).
  pages/        One file per screen.
  audience.ts   Who can see a file: labels and the canSee rule.
  constants.ts  Lists used in forms (subjects, years, programmes) and the college domain.
  hooks.ts      Small React helpers (debounced value, online/offline).
  revise.ts     The Revise list, saved in the browser.
  toast.ts      useToast() for pop-up messages.
  format.ts     Formats sizes and dates.
  types.ts      Shapes of a file and a user profile.
  router.tsx    Which URL shows which screen.
```

## How it was built (step by step)

Each step is one commit, so `git log` shows the same story.

1. **Scaffold**: Vite React + TypeScript template, then React Router, TanStack Query and Tailwind.
2. **Layout**: header with the app name and nav links; every screen renders inside it.
3. **Library and My files**: search and filter public files; a table of your own files. Mock data only.
4. **Upload**: form with validation (file type, 50 MB limit, title, subject, course code, year) and a fake progress bar.
5. **File detail and Profile**: open a file, download, change visibility, delete; edit your name, department and semester.
6. **Text encoding fix**: characters like `…`, `·`, `←` and curly quotes had been saved
   double-encoded, so the Upload page showed `Chooseâ€¦` instead of `Choose…`.
   All files are UTF-8 again, and `.editorconfig` tells VS Code to keep them that way.
   Tip: don't save source files with PowerShell `Set-Content`; it uses the wrong encoding.
7. **Sign-in page**: Microsoft sign-in removed. Two ways in:
   - **Continue with Google**, for NITM Google accounts.
   - **Email and password**. Only emails ending in exactly `@nitm.ac.in` are accepted,
     for example `T24cs001@nitm.ac.in` (letter case doesn't matter). Look-alikes such as
     `a@nitm.ac.in.evil.com` or `a@gmail.com` get a clear error. The rule is `isCollegeEmail`
     in `src/api/auth.ts`; the domain is `COLLEGE_DOMAIN` in `src/constants.ts`.
   - Every screen now needs you to be signed in: if you aren't, the app sends you to `/login`.
     In mock mode any password works and you stay signed in until you close the tab or press Sign out.
8. **Who can see it**: on Upload (and later on the file page) you pick one of
   **Only me** (private), **All students**, **B.Tech**, **M.Tech** or **PhD**, plus a
   **Year of study** (All years, 1st year, 2nd year…; M.Tech stops at 2nd, B.Tech at 4th, PhD at 5th).
   A line under the choices says who will see it, e.g. "Visible to: 2nd-year B.Tech students".
   - The rule is `canSee` in `src/audience.ts`: owners always see their own files; everyone
     else sees a public file only if their programme and year match.
   - Profile now has a **Programme** field. Your year of study comes from your semester
     (semesters 1-2 = 1st year, 3-4 = 2nd year…).
   - The shared picker is `src/components/AudiencePicker.tsx`.
   - In the mock data, "Computer Networks 2023 mid-sem" is for M.Tech only and
     "Linear algebra problem set" is for 2nd-year B.Tech only, so changing your
     programme in Profile changes what the Library shows.
9. **Loading, empty and error states, and toasts**
   - **Toasts**: small messages bottom-right for "Profile saved", "Deleted …", "Signed out",
     "Saved. Visible to: …". They close by themselves after 4 seconds. In code:
     `const toast = useToast(); toast('Saved.');` (`src/toast.ts`, drawn by `src/components/Toaster.tsx`).
   - **Loading**: grey pulsing boxes while data loads (already there), plus "Searching…" in the Library.
   - **Empty**: the Library tells you whether nothing matches your search (with a
     **Clear search and filters** button) or nobody has shared anything yet (with a link to Upload).
   - **Errors**: a red box with **Try again** when loading fails; a full "Something went wrong"
     page with **Reload** if a screen crashes (`src/pages/RouteError.tsx`); an amber banner when you're offline.
   - The Library waits until you pause typing (0.3 s) before searching (`useDebouncedValue` in `src/hooks.ts`).
10. **Exam Crunch** (`/crunch`): the 10 public files downloaded most in the last 7 days at your
    college, most downloaded first, with an optional course-code filter (e.g. `CS301`).
    It matches the backend's `GET /files/crunch?courseCode=` endpoint. Every download you make
    counts once per file, like on the backend.
11. **Revise** (`/revise`): your personal revision checklist. Press **Add to Revise** on a file
    page or in Exam Crunch; on Revise, files are grouped by subject, you tick them off as you
    revise, a bar shows your progress, and **Clear revised files** tidies up.
    The list is saved in this browser (localStorage), one list per signed-in email, so it works
    without the backend. The code is in `src/revise.ts`.
