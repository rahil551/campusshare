# CampusShare web app

The website students use to share notes and past papers with their college.
Built with React 19, TypeScript, Vite, React Router, TanStack Query and Tailwind CSS.

Right now the app runs on **mock data** (fake files and a fake user kept in memory),
so you can click through every screen without the backend running.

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
  constants.ts  Lists used in forms (subjects, years).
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
