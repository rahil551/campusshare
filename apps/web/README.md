# CampusShare web app

The website students use to share notes and past papers with their college.
Built with React 19, TypeScript, Vite, React Router, TanStack Query and Tailwind CSS.

Right now the app runs on **mock data** (fake files and a fake user kept in memory),
so you can click through every screen without the backend running.
Sign in with any password and an email at one of the two demo colleges, `@nitm.ac.in` (NIT Meghalaya)
or `@example.edu` (Example University), or press **Continue with Google**. Each college only sees
its own files. To try the teacher side of Discussions (deleting any post, a Teacher
badge), sign in as `teacher@` at either domain, e.g. `teacher@example.edu`.

## How to start

You need Node.js 24 and pnpm 12 (see the setup guide).

```powershell
cd C:\Monorepo
pnpm install
pnpm --filter web dev
```

Open http://localhost:5173.

### Mock or live

The app runs in one of two modes, chosen by `VITE_API` in `apps/web/.env.local`
(copy `.env.example`; restart the dev server after changing it):

| Mode | What you get | Needs |
| --- | --- | --- |
| `mock` (default) | Fake data. Sign in with email + password or Google, no servers. | Nothing |
| `live` | Real sign-in through the BFF: **Continue with Google** only. Files are still demo data. | Auth service (3001) and BFF (3000) running, your college email on the Google test-user list |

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
   - In the mock data, "Computer Networks 2023 mid-sem" is for M.Tech and PhD only and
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
12. **Upload file types match the backend**: file-svc only accepts PDF, DOCX, PPTX, PNG and JPG,
    so the Upload page no longer offers old `.doc`/`.ppt` files and says so before uploading.
13. **Sign-in redesign**: a two-column page on desktop (blue brand panel with the CampusShare
    logo, form on the right) and a single column on phones. Email and password come first,
    **Continue with Google** is last. No example email and no extra small print.
    The logo is `src/components/Logo.tsx`.
14. **Several programmes at once**: "Who can see it?" is now three radio buttons:
    **Only me**, **All students**, **Selected programmes**. With Selected programmes you tick
    any mix of **B.Tech**, **M.Tech** and **PhD** (e.g. B.Tech + M.Tech, or only PhD); at least one
    stays ticked. Each programme has its own year selector, so one upload can reach
    B.Tech 4th year, M.Tech 1st year and PhD 2nd year. All years applies only to that programme.
    The optional `yearsByProgramme` map overrides the shared `yearOfStudy` for each selected programme.

15. **New design for the whole app**, using the same look as the team's Achievements spec:
    - **Font:** Schibsted Grotesk, self-hosted in `public/fonts` (see step 16).
    - **Colours:** ink `#0a0a0a`, emerald `#00a86b`, mint `#c8f2de`, pink `#ffd6e0`, mist `#f2f2f0`,
      muted `#555555`. They're Tailwind colours (`bg-ink`, `text-muted`, `bg-emerald`…), set in `src/index.css`.
    - **Shapes:** 1.5 px black outlines on cards and chips, 28 px corners on big cards, 20 px on small ones,
      pill-shaped buttons at least 44 px tall.
    - **Shared styles:** `src/ui.ts` holds the button, field and card classes (`ui.primary`, `ui.outline`,
      `ui.input`…). Use these instead of writing new ones, so every screen matches.
    - **New building blocks:** `icons.tsx` (line icons, no emoji), `Select`, `PageHeader`, `Avatar`,
      `EmptyState`, and `src/styles.ts` (one fixed colour per subject, file type labels, initials).
    - **Screens:** Upload and Profile in the header (green **+ Upload** button and your initials);
      sign-in with a black panel of fanned note cards; Library with subject chips; Upload with a drag-and-drop
      box, numbered steps and a live preview card; colourful file pages; Exam Crunch hero with ranked rows;
      Revise with a big progress counter.
    - Checked on a 1280 px desktop, a 700 px window and a 375 px phone.
16. **Polish pass** (with the [impeccable](https://github.com/pbakaus/impeccable) design skill):
    - The font is now **self-hosted** (`public/fonts`, SIL Open Font License): no requests to Google,
      and it works offline and on Amplify with nothing extra.
    - Sign-in card stack rebuilt so no card covers another card's title (the design checker found
      titles 63% hidden).
    - Hard black "offset" shadows replaced with a soft lift (`shadow-lift` in `index.css`).
    - Removed the small "NITM" label above the Library title and the 1/2/3 numbers on Upload's sections.
    - Revise shows "1 of 2 files revised" instead of a big-number block.
    - Placeholder text darkened to pass contrast (7.4:1); themed text cursor, scrollbars and
      balanced headings; counters use even-width digits.
    - Design checker: `impeccable detect` reports no findings on desktop and phone.
17. **PRODUCT.md**: who CampusShare is for and why, written with `/impeccable init`: any college,
    each campus its own private space, used all semester, replacing WhatsApp groups, Drive links and
    photocopies. Design tools read it before changing the app.
18. **Works for any college** (step 7 was NITM-only; this replaces its email rule):
    - The college comes from the email you sign in with, using the same rule as auth-svc: the
      email's domain (or a parent domain, so `cse.nitm.ac.in` counts) must match a college on
      CampusShare. Look-alikes such as `a@nitm.ac.in.evil.com` don't match. Anything else gets
      "Your college isn't on CampusShare yet."
    - Each college is its own space: the Library, My files, Exam Crunch, file links and downloads
      only cover your college's files. A link to another college's file shows "Not found".
    - Screens name your college ("Everyone at Example University", Library, Profile) instead of NITM.
    - Mock data has two demo colleges in `src/api/mock.ts` (`MOCK_COLLEGES`). Every sample file
      belongs to NIT Meghalaya, so an `@example.edu` account starts with an empty Library.
      The demo has one sample person, so the name stays the same whichever email you use.
19. **Real sign-in through the BFF** (the team's "Frontend sign-in guide", 19 Dec 2026), in live mode:
    - **Continue with Google** is a plain link to `/auth/login` (never `fetch`). The BFF handles Google,
      `/auth/callback` and the HttpOnly `cs_sid` cookie, then returns to `/` or `/login?error=college|expired|failed`,
      which show the guide's messages (unknown codes show the general one).
    - `GET /api/me` decides who is signed in (200 = signed in, 401 = sign-in page), at most every 5 minutes.
      Signed-in users who open `/login` go straight to the app.
    - **Sign out** posts to `/auth/logout`, forgets everything cached and goes to `/login`, even if the request fails.
    - Any 401 from any request (session ended elsewhere) clears the cache and returns to `/login` (`src/main.tsx`).
    - One helper for every call, `src/api/http.ts`: relative URLs, cookie only. The app never stores a token,
      never sends an Authorization header, never calls the services on 3001/3003 directly, and never sends `collegeId`.
    - The email + password form exists **only in mock mode**: the backend has no password sign-in.
    - `/api/me` only returns id, email, role and collegeId. Until a profile service exists, name, department,
      programme and semester are kept in this browser (Profile page says so), and screens say "your college".
    - Files don't go through the BFF yet, so live mode still shows the demo files.
    - Tested against a stand-in BFF that follows the guide: all seven checks on the guide's test list pass
      (signed-out redirect, Google sign-in lands on `/`, refresh keeps you in, Gmail gets `error=college`,
      logout and back button, no token in storage and `cs_sid` unreadable by scripts, no requests to 3000/3001).
20. **Home, new Library and file page** (from the team's design of 20 Dec 2026):
    - Menu: Home, Library, Exam Crunch, Revise, Discussions, Tools, My files. Home is `/`, the Library
      moved to `/library`, and Tools (`/tools`) holds Achievements.
    - **Home** (`src/pages/Home.tsx`): a countdown to your next exam, revision progress with a streak,
      the top 3 of Exam Crunch, the latest announcement and the next study session.
      Exam dates are added by each student (`src/exams.ts`) and the streak counts the days you ticked
      something in Revise (`src/revise.ts`); both are saved in the browser like the Revise list.
    - **Library**: cards with downloads this week and Download / Revise buttons, subject chips with
      counts, a year filter, sorting (most downloaded or newest), "Past papers only" and a note with
      the past papers added this week.
    - **Upload** asks for a type: End-sem paper, Mid-sem paper, Notes or Other (`docType`).
    - **File page**: two columns, with a More menu (copy link), "Revise with AI", an owner-only
      settings box and a note on storage (private S3, download links expire after 5 minutes, as in
      file-svc). **Revise with AI shows built-in sample text** for the file's subject, labelled as a
      sample, until real AI is connected (`src/api/ai.ts`).
    - **Study sessions** in Discussions: a third post type with a date, time and place that people join.
    - The design's emoji are drawn with the app's line icons, and college names come from the profile.
21. **Four Library and Upload helpers** (ideas agreed on 20 Dec 2026):
    - **Paper type on cards:** end-sem and mid-sem papers get a black tag, notes an outlined one,
      so past papers stand out while scrolling.
    - **Exam banner:** when one of your exams (added on Home) is 14 days away or closer, the
      Library says e.g. "DBMS end-sem in 5 days · 1 past paper for CS301" with **Show them**, or
      **Ask for them** when there are none. Otherwise the "past papers added this week" note shows.
    - **Ask for it:** a Library search with no results offers **Ask for it in Discussions**. The new
      post opens with the course code (taken from the search) and a title filled in. These travel as
      router state, not in the URL, so what a student typed never lands in history or logs
      (`src/features/discussions/prefill.ts`).
    - **Duplicate check on Upload:** for an end-sem or mid-sem paper, once the course code and year
      are filled in, files with the same course, year and type are listed ("shared by …" or "you
      uploaded it") with an **Open in a new tab** link. It never blocks the upload. Notes aren't
      checked, since one course has many different notes.
    - The mockups' wording was kept truthful on purpose: no invented page counts, "S3 storage" rather
      than "Amazon S3" until production storage is confirmed, real counts, and line icons, not emoji.
22. **Course page** (`/courses/CS301`, from the team's design of 20 Dec 2026):
    - Header with the subject, course name, programme and year, teacher, file and discussion counts,
      students, and the official exam as "End-sem in 5 days · Fri 25 Dec".
    - Tabs (arrow keys move between them): **Files** (each with Add to Revise), **Discussions** (with
      "New post for CS301", filled in), **Announcements**, **Exam info** (date, time, room, syllabus).
    - Side cards: the exam, the latest announcement and the latest discussion.
    - Course details come from a new mock courses API (`src/api/courses.ts`, later `GET /api/courses/:code`);
      files, discussions and "in N days" are counted from the real data. A course with files but no
      record still gets a page, showing only what is known. Unknown codes show "Not found".
    - Course codes now link here from Library cards, the file page and discussion pages.
    - Announcements may name a course (optional; empty means the whole college), so a teacher can post
      to one course.
    - Fix: on phones the Library's year and sort boxes stack, so "Sort: Most downloaded" is no longer cut off.
23. **Courses in the menu** (Home, Library, **Courses**, Exam Crunch, Revise, Discussions, Tools, My files):
    - `/courses` lists every course at the student's college: subject colour, code with programme and
      year, name, teacher, file and discussion counts, and "End-sem in 5 days" when an exam is coming
      (those come first). Search by code, name or teacher; **My year** shows only courses for the
      programme and year set in Profile.
    - Each card opens the course page, which now highlights Courses in the menu and goes back to Courses.
    - Courses come from `listCourses` in `src/api/courses.ts` (later `GET /api/courses`): the courses on
      record plus any course code that has files.
    - With eight menu items, the items are a little narrower from 1280 px up so the menu, Upload and your
      initials still fit on one row.
24. **Study sessions removed, Courses for your year, Calendar in Tools** (20 Dec 2026):
    - **Study sessions are gone** (steps 20 and 21 added them): no Study session post type, filter
      or sample posts in Discussions, no date, time and place fields on New post, no Join button, and
      no next-session card on Home. Discussions and announcements are unchanged. The backend no
      longer needs the session routes.
    - **Courses shows only your year**: the courses for the programme and year in Profile. Without
      them (or for teachers) every course is shown; students get a note to set them in Profile.
    - **Calendar** (`/calendar`, a card in Tools): a month view of your exams: the official exam dates
      for your courses (black) and the dates you added yourself (green; **Add exam date** uses Home's
      exam form). A date already on the course timetable shows once. Click a day to see its exams, or
      use the arrow keys (Home/End for the week); **Coming up** lists the next five. Day buttons are at
      least 44 px wide on a 375 px phone.

## Connecting the real backend

Every call to the backend goes through `src/api/` (`auth.ts`, `me.ts`, `files.ts`).
Each function has a `Later:` comment naming the real endpoint. To go live, replace the
mock body of each function with a `fetch` to that endpoint; the screens don't change.
In development, Vite already forwards `/api` and `/auth` to the BFF on `http://localhost:3000`
(`vite.config.ts`).

**Status on 19 Dec 2026:** sign-in is wired to the BFF contract (step 19), but the BFF on `dev` only has a
health check so far; the routes below are still needed. Earlier status: there was no BFF on port 3000
and no real sign-in. What exists on `dev` and what's missing:

| The web app needs | Endpoint (through the BFF) | On `dev` today |
| --- | --- | --- |
| Email + password sign-in, any college on CampusShare | `POST /auth/login` `{ email, password }` sets a session cookie; 401 wrong password, 403 college not on CampusShare | Missing. auth-svc has no passwords, only the dev-only `POST /dev/token`. |
| Google sign-in, any college on CampusShare | `GET /auth/login?provider=google`, back to `/login?error=college` when the account's college isn't on CampusShare | Missing |
| Sign out | `POST /auth/logout` | auth-svc has it, but it takes the refresh token in the body; the BFF should read it from the cookie. |
| Who am I | `GET /api/me` (including `college: { id, name, shortName, domain }`), `PATCH /api/me` (name, department, programme, semester) | Missing (no user service yet) |
| Library | `GET /api/files/public?q=&subject=&year=&pastPapersOnly=&sort=downloads\|newest`, each file with `downloads` (last 7 days); `GET /api/files/public/stats` for past papers added this week | file-svc `GET /files/public`, but no `q` text search, no type filter, no sort and no download counts per file |
| File type | `docType` (`END_SEM`, `MID_SEM`, `NOTES`, `OTHER`) on upload and on every file | Missing |
| Revise with AI | `POST /api/files/:id/revise` -> `{ summary, keyPoints, questions }` | Missing (the app shows sample text) |
| My files | `GET /api/files/mine` | Yes |
| File page | `GET /api/files/:id` | Yes, but the response has no `ownerId` or owner name, which the page needs to show "Uploaded by" and the owner buttons |
| Upload | `POST /api/files` then `PUT` to `uploadUrl` then `POST /api/files/:id/complete` | Yes. It also needs a `university` field. |
| Change who can see it | `PATCH /api/files/:id` `{ visibility, audience }` | Only `visibility` (PRIVATE/PUBLIC) |
| Delete, Download, Exam Crunch | `DELETE /api/files/:id`, `GET /api/files/:id/download`, `GET /api/files/crunch?courseCode=` | Yes |

**Important: audiences (B.Tech / M.Tech / PhD / year) need backend support before going live.**
file-svc doesn't know about them yet. Its create schema silently drops fields it doesn't know,
so a file meant for "2nd-year B.Tech" would be saved as public to **everyone**. Before connecting
Upload to the real backend, file-svc needs `audienceProgrammes` (a list: BTECH, MTECH, PHD; empty
means all), a shared year and per-programme year overrides on `File`, and
must filter `/files/public`, `/files/:id`, `/files/:id/download` and `/files/crunch` by the
viewer's programme and year (the same rule as `canSee` in `src/audience.ts`). Until then, only
offer **Only me** and **All students** in live mode.
