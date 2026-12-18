# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

College students, at any campus that signs up. Each college uses CampusShare on its own: students
only ever see their own college's files and people.

They use it **all semester**, not only before exams: sharing class notes, assignments and past
papers, and finding what classmates and seniors have shared. Most students both upload and download.

## Product Purpose

One place per campus for study material. Today it is scattered across WhatsApp groups (forwarded and
hard to find later), Google Drive links passed around by seniors and class reps, and asking seniors
or photocopying printed notes. CampusShare keeps it searchable by subject, course code and year, with
the uploader in control of who can see each file.

Success measures beyond the current contest goal are **undecided**.

## Positioning

- **Campus-only by sign-in:** students sign in with their college email domain, so each college's
  space holds only its own students.
- **Sharing aimed at the right people:** an uploader can keep a file private, share it with the whole
  college, or limit it to chosen programmes (B.Tech, M.Tech, PhD, in any mix) and a year of study.
- **What peers actually use:** Exam Crunch shows the files downloaded most at your college this week.

## Operating Context

- Phones and laptops, in hostels, libraries and classrooms; usage peaks before exams.
- Current milestone: an AWS contest submission on **20 December 2026** (demo video and writeup), with
  a goal of getting 10+ classmates to try it first. Real use by colleges follows.
- The web app runs on mock data until the BFF and real sign-in exist (see `README.md`,
  "Connecting the real backend").

## Capabilities and Constraints

- **Screens:** Library (search and filter), My files, Upload, file page (download, add to Revise,
  change who can see it, delete), Exam Crunch, Revise (personal revision checklist, saved on the
  device), Profile (programme and semester). Achievements (swipe deck of student achievements) is
  specified but not built.
- **Sign-in:** college email and password, or Google. Only the college's own email domain is accepted.
- **Files:** PDF, Word (.docx), PowerPoint (.pptx), PNG or JPG, up to 50 MB.
- **Terminology:** Library, My files, Upload, Exam Crunch, Revise, Achievements, "Who can see it",
  programme (B.Tech, M.Tech, PhD), year of study.
- **Backend:** NestJS services (auth-svc, file-svc; user-svc planned) behind a BFF, hosted on AWS.
  Audiences by programme and year are not yet supported by file-svc.
- **Undecided:** how a new college is added and named in the app; whether faculty post material;
  success metrics after the contest.
- **Colleges:** a student's college comes from their email domain (auth-svc keeps the list).
  The web app never hard-codes a college; demo colleges live only in the mock data.

## Brand Commitments

- Name: **CampusShare**.
- The team's Achievements spec (19 December 2026) is the binding visual reference for the app.

## Evidence on Hand

- No real users, downloads, testimonials or usage numbers yet: all content in the app is mock data
  (`src/api/mock.ts`). Do not present mock numbers as real.

## Product Principles

1. **Each campus is its own space.** Never mix colleges, and never show one college's files or
   people to another.
2. **Finding beats hunting.** Everything a student needs should be findable in seconds, unlike a
   scrolled-past WhatsApp message.
3. **The uploader decides who sees it.** Files start private; sharing is a deliberate choice.
4. **Useful every week.** Design for regular sharing all semester, with exam-time help on top.
5. **Honest state.** Show only real content and real status; no invented numbers.

## Accessibility & Inclusion

The team's Achievements spec requires real buttons with labels, screen-reader announcements for
changing content, tap targets of at least 44×44 px, 16 px inputs on phones, keyboard support, and
respecting reduced motion. Screens must work on a 360 px wide phone.
