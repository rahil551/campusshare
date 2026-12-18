export type Programme = 'BTECH' | 'MTECH' | 'PHD';

export type Visibility = 'PRIVATE' | 'PUBLIC';

// Who can see a PUBLIC file. null means "any": { programme: null, yearOfStudy: null }
// is every student at the college. Ignored for PRIVATE files (only the owner).
export type Audience = {
  programme: Programme | null;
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

export type Profile = {
  id: string;
  email: string;
  role: 'STUDENT' | 'STAFF' | 'FACULTY' | 'ADMIN';
  displayName: string;
  department: string;
  programme: Programme;
  semester: number;
};
