// Sample discussions for building the board before a backend exists.
// Only files in src/api/ may import this. The texts name no college or place:
// the app is for any institute, and the demo colleges are only examples.
import type { Role, ThreadKind } from '../types';

export type MockThread = {
  id: string;
  collegeId: string;
  kind: ThreadKind;
  courseCode: string | null; // discussions and sessions; optional for announcements
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  createdAt: string;
  // Study sessions only (null otherwise).
  startsAt: string | null;
  place: string | null;
  goingOthers: number; // sample count of other people who joined
};

export type MockReply = {
  id: string;
  threadId: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  createdAt: string;
  editedAt: string | null;
};

// Times are relative to when the app loads, so "2 h ago" always reads right.
const LOADED = Date.now();
const ago = (minutes: number) => new Date(LOADED - minutes * 60_000).toISOString();
const H = 60;
const D = 24 * H;

// People. u1 is the sample student and t1 the sample teacher (see mock.ts).
const P = {
  priya: { authorId: 'u1', authorName: 'Priya Sharma', authorRole: 'STUDENT' as Role },
  arjun: { authorId: 'u2', authorName: 'Arjun Das', authorRole: 'STUDENT' as Role },
  meena: { authorId: 'u3', authorName: 'Meena Kharkongor', authorRole: 'STUDENT' as Role },
  rohit: { authorId: 'u4', authorName: 'Rohit Singh', authorRole: 'STUDENT' as Role },
  ananya: { authorId: 'u5', authorName: 'Ananya Das', authorRole: 'STUDENT' as Role },
  karan: { authorId: 'u6', authorName: 'Karan Mehta', authorRole: 'STUDENT' as Role },
  rao: { authorId: 't1', authorName: 'Dr. Kavita Rao', authorRole: 'FACULTY' as Role },
  nair: { authorId: 't2', authorName: 'Prof. Sunita Nair', authorRole: 'FACULTY' as Role },
  sam: { authorId: 'x1', authorName: 'Sam Okafor', authorRole: 'STUDENT' as Role },
  moore: { authorId: 'xt1', authorName: 'Dr. Helen Moore', authorRole: 'FACULTY' as Role },
};

type Person = (typeof P)[keyof typeof P];

const NOT_A_SESSION = { startsAt: null, place: null, goingOthers: 0 };

// courseCode: the course it's about, or null for the whole college.
const announcement = (
  id: string, collegeId: string, who: Person, minutesAgo: number, title: string, body: string, courseCode: string | null = null,
): MockThread => ({
  id, collegeId, kind: 'ANNOUNCEMENT', courseCode, title, body, ...who, createdAt: ago(minutesAgo), ...NOT_A_SESSION,
});

const discussion = (id: string, collegeId: string, courseCode: string, who: Person, minutesAgo: number, title: string, body: string): MockThread => ({
  id, collegeId, kind: 'DISCUSSION', courseCode, title, body, ...who, createdAt: ago(minutesAgo), ...NOT_A_SESSION,
});

// A session `daysAhead` days from today at hour:minute local time.
function at(daysAhead: number, hour: number, minute = 0): string {
  const d = new Date(LOADED);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const session = (
  id: string, collegeId: string, courseCode: string, who: Person, minutesAgo: number,
  title: string, body: string, startsAt: string, place: string, goingOthers: number,
): MockThread => ({
  id, collegeId, kind: 'SESSION', courseCode, title, body, ...who, createdAt: ago(minutesAgo), startsAt, place, goingOthers,
});

function reply(id: string, threadId: string, who: Person, minutesAgo: number, body: string): MockReply {
  return { id, threadId, body, ...who, createdAt: ago(minutesAgo), editedAt: null };
}

const C = 'c-nitm';
const X = 'c-example';

export const mockThreads: MockThread[] = [
  announcement('d1', C, P.rao, 2 * D,
    'DBMS end-sem syllabus: units 1 to 5',
    'The end-sem exam covers units 1 to 5. Transactions and concurrency control (unit 6) will not be asked.\n\nPost any doubts about the syllabus as a reply here, so everyone sees the answer.',
    'CS301'),
  announcement('d2', C, P.nair, 5 * H,
    'Computer Networks lab 4 deadline moved to Monday',
    'Lab 4 (socket programming) is now due on Monday at 5 pm. Submit through the usual form. No further extensions.',
    'CS303'),
  discussion('d3', C, 'CS302', P.arjun, 26 * H,
    'Why does SJF need to know burst times in advance?',
    "In the notes, Shortest Job First picks the process with the smallest next CPU burst. But how can the scheduler know the burst before the process runs? Isn't that impossible in a real OS?"),
  discussion('d4', C, 'CS301', P.rohit, 20 * H,
    'Is a candidate key always a superkey?',
    'I keep mixing these up. Is every candidate key a superkey, or is it the other way round?'),
  discussion('d5', C, 'CS303', P.priya, 3 * H,
    'Difference between flow control and congestion control in TCP?',
    'Both slow the sender down. What is the actual difference, and which window belongs to which?'),
  discussion('d6', C, 'CS201', P.meena, 3 * D,
    'Good resources for practising graph problems?',
    'Share whatever helped you with BFS, DFS and shortest paths. Videos, problem lists, anything.'),
  discussion('d7', C, 'MA201', P.ananya, 30 * H,
    'Quick way to check if vectors are linearly independent?',
    'For three vectors in R3, is there something faster than solving the whole system?'),
  discussion('d9', C, 'CS301', P.karan, 9 * H,
    'Study group for the DBMS end-sem this weekend?',
    "Thinking Saturday 10 am in the library group room. We can go through the previous years' papers together."),
  discussion('d10', C, 'CS201', P.rohit, 4 * D,
    'Why is quicksort O(n²) in the worst case?',
    'Average case is n log n. What input makes it so slow?'),

  session('s1', C, 'CS301', P.karan, 5 * H,
    'DBMS past papers group',
    "We'll go through the 2023 and 2024 end-sem papers question by question. Bring your attempts.",
    at(1, 10), 'Library room 2', 8),
  session('s2', C, 'CS302', P.meena, 26 * H,
    'OS scheduling problems walkthrough',
    'Gantt charts for FCFS, SJF and Round Robin, then the past-paper numericals.',
    at(3, 16), 'Seminar hall B', 4),

  announcement('x1', X, P.moore, 1 * D,
    'Essay topics are now on the course page',
    'Pick one of the five topics and tell your tutor by Friday.'),
  discussion('x2', X, 'EC101', P.sam, 6 * H,
    'What makes something a public good?',
    'Is it enough that the government pays for it, or is there a stricter definition?'),
];

export const mockReplies: MockReply[] = [
  reply('r1', 'd1', P.ananya, 40 * H, 'Will normalization be asked only up to BCNF, or 4NF as well?'),
  reply('r2', 'd1', P.rao, 38 * H, "Up to BCNF. 4NF is not in this year's syllabus."),
  reply('r3', 'd3', P.meena, 24 * H, 'I think it estimates the next burst from the previous ones, but I am not sure how.'),
  reply('r4', 'd3', P.nair, 22 * H,
    'Right, it cannot know it exactly. Real schedulers predict the next burst with an exponential average of past bursts: next = a × last burst + (1 − a) × previous guess. That is why pure SJF is mainly a benchmark: it is provably optimal for average waiting time, so we compare real algorithms against it.'),
  reply('r5', 'd3', P.arjun, 21 * H, 'That makes sense, thank you!'),
  reply('r6', 'd4', P.priya, 19 * H,
    'Every candidate key is a superkey, but not the other way round. A candidate key is a minimal superkey: remove any attribute and it no longer identifies rows uniquely.'),
  reply('r7', 'd6', P.arjun, 70 * H, 'Do the graph section of any standard problem list in order. The first 15 problems cover BFS and DFS well.'),
  reply('r8', 'd6', P.karan, 60 * H, 'Draw every graph by hand before coding. Sounds slow, saves time.'),
  reply('r9', 'd6', P.rao, 50 * H, 'Chapter 22 of the reference textbook has exercises with solutions at the end. Start with 22.2.'),
  reply('r10', 'd7', P.karan, 28 * H, 'Put them as rows of a 3×3 matrix. If the determinant is not zero, they are independent.'),
  reply('r11', 'd9', P.meena, 8 * H, 'Count me in.'),
  reply('r12', 'd9', P.rohit, 7 * H, 'Me too, but can we start at 11?'),
  // A long thread, to see how the page handles many replies.
  reply('r14', 'd9', P.karan, 6 * H + 50, '11 works. Group room is booked from 11 to 2.'),
  reply('r15', 'd9', P.ananya, 6 * H + 20, 'Can I join? I have the 2022 and 2023 papers with solutions.'),
  reply('r16', 'd9', P.karan, 6 * H, 'Yes please, bring them!'),
  reply('r17', 'd9', P.arjun, 5 * H + 30, 'Which units are we doing first? I would like to start with normalization.'),
  reply('r18', 'd9', P.meena, 5 * H, 'Normalization, then SQL queries, then indexing. Transactions are not in the syllabus.'),
  reply('r19', 'd9', P.priya, 4 * H, 'I made a one-page summary of the normal forms: https://example.com/notes/dbms-normal-forms-1nf-2nf-3nf-bcnf-summary-with-worked-examples-final-version.pdf'),
  reply('r20', 'd9', P.rohit, 3 * H, 'That summary is great, thanks.'),
  reply('r21', 'd9', P.rao, 2 * H, 'Good idea, all of you. If you get stuck on the 2023 paper question 4, bring it to my office hours on Monday.'),
  reply('r22', 'd9', P.karan, 1 * H, 'See everyone at 11 on Saturday.'),
  reply('r13', 'd10', P.rao, 90 * H,
    'When the pivot is always the smallest or largest element, for example picking the first element of an already sorted array. Each split then removes just one element, so you get n + (n − 1) + … = O(n²). Random pivots make this very unlikely.'),
  reply('x-r1', 'x2', P.moore, 5 * H, 'Economists use two tests: non-rival and non-excludable. Who pays for it is a separate question.'),
];

// "threadId|userId" for each person who joined a study session. A Set, so joining twice
// changes nothing: the same rule a composite key would give the backend.
export const mockGoing = new Set<string>();
