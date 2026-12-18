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
  createdAt: string;
};

// A file in Exam Crunch: how many students downloaded it in the last 7 days.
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
