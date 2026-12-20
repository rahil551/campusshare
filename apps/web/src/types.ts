export type Programme = 'BTECH' | 'MTECH' | 'PHD';

export type Visibility = 'PRIVATE' | 'PUBLIC';

// Who can see a PUBLIC file. An empty list or null means "any":
// { programmes: [], yearOfStudy: null } is every student at the college.
// { programmes: ['BTECH', 'MTECH'], yearOfStudy: 2 } is 2nd-year B.Tech and M.Tech students.
// Ignored for PRIVATE files (only the owner).
export type Audience = {
  programmes: Programme[];
  yearOfStudy: number | null;
};

export type Access = {
  visibility: Visibility;
  audience: Audience;
};

// What kind of file it is, chosen on Upload. END_SEM and MID_SEM are past papers.
export type DocType = 'END_SEM' | 'MID_SEM' | 'NOTES' | 'OTHER';

export type FileItem = {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  subject: string;
  courseCode: string;
  year: number;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  visibility: Visibility;
  audience: Audience;
  status: 'PENDING' | 'READY';
  docType: DocType;
  createdAt: string;
};

// A file with how many students downloaded it in the last 7 days
// (Exam Crunch, the Library cards and the file page).
export type CrunchItem = FileItem & { downloads: number };

// A college on CampusShare. Each college is its own private space: students
// only see their own college's files. Students are matched to a college by email domain.
export type College = {
  id: string;
  name: string; // full name, e.g. "Example University"
  shortName: string; // used in sentences, e.g. "Everyone at Example University"
  domain: string; // e.g. "example.edu"
};

export type Profile = {
  id: string;
  email: string;
  college: College;
  role: 'STUDENT' | 'STAFF' | 'FACULTY' | 'ADMIN';
  displayName: string;
  department: string;
  // null until the student sets it on the Profile page.
  programme: Programme | null;
  semester: number | null;
};

// ---- Achievements (spec of 19 December 2026) ----
export type AchievementCategory = 'HACKATHON' | 'RESEARCH' | 'SPORTS' | 'INTERNSHIP' | 'PROJECT' | 'CULTURAL';

// API values. Shown as Love, Fire, Inspiring and Congrats.
export type ReactionKind = 'LOVE' | 'FIRE' | 'STAR' | 'CHEER';

// Same shape as the User service's AchievementDto.
export type Achievement = {
  id: string;
  category: AchievementCategory;
  title: string;
  detail: string | null;
  achievedOn: string; // 'YYYY-MM-DD'
  createdAt: string; // ISO
  author: { id: string; name: string; branch: string | null };
  hasProof: boolean;
  counts: Record<ReactionKind, number>;
  mine: Record<ReactionKind, boolean>;
};

export type AchievementPage = { items: Achievement[]; nextCursor: string | null };

export type NewAchievement = {
  category: AchievementCategory;
  title: string;
  detail?: string;
  achievedOn: string;
};

// ---- Discussions ----
export type Role = Profile['role'];

// DISCUSSION: anyone, about one course (it has a course code).
// SESSION: a study session for one course, with a time and place that people can join.
// ANNOUNCEMENT: anyone, for everyone, pinned at the top of the board.
export type ThreadKind = 'DISCUSSION' | 'SESSION' | 'ANNOUNCEMENT';

// A course's official exam, published by the college (not a student's own reminder).
export type CourseExam = {
  kind: 'END_SEM' | 'MID_SEM';
  date: string; // 'YYYY-MM-DD'
  time: string; // 'HH:MM', 24 h; may be empty
  room: string; // may be empty
  notes: string; // syllabus and format, e.g. "Units 1 to 5. 3 hours, 100 marks."; may be empty
};

// One course at the student's college. Unknown details are null and simply not shown.
export type Course = {
  code: string; // e.g. CS301
  name: string; // e.g. "Database Management Systems"
  subject: string; // the Library subject, for colours and filters
  programme: Programme | null;
  yearOfStudy: number | null;
  teacher: string | null;
  studentCount: number | null;
  exam: CourseExam | null;
};

// The extra details of a study session.
export type SessionInfo = {
  startsAt: string; // ISO
  place: string;
  going: number; // how many people joined, you included
  goingMine: boolean;
};

export type PostAuthor = {
  name: string;
  role: Role;
  isYou: boolean;
};

export type ThreadSummary = {
  id: string;
  kind: ThreadKind;
  courseCode: string | null; // discussions and sessions; optional for announcements
  title: string;
  excerpt: string;
  session: SessionInfo | null; // study sessions only
  author: PostAuthor;
  createdAt: string;
  lastActivityAt: string;
  replyCount: number;
};

export type Reply = {
  id: string;
  body: string;
  author: PostAuthor;
  createdAt: string;
  editedAt: string | null; // set when the author changed it
  canEdit: boolean; // the author only: nobody else may change your words
  canDelete: boolean; // the author, or a teacher (moderation)
};

export type Thread = ThreadSummary & {
  body: string;
  replies: Reply[]; // oldest first
  canDelete: boolean; // the author, or a teacher (moderation); decided by the server
  canJoin: boolean; // a study session that hasn't started yet
};

export type NewThread = {
  kind: ThreadKind;
  courseCode?: string; // required for discussions and sessions, optional for announcements
  title: string;
  body: string;
  startsAt?: string; // sessions only: ISO, in the future
  place?: string; // sessions only
};
