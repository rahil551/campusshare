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
  visibility: 'PRIVATE' | 'PUBLIC';
  status: 'PENDING' | 'READY';
  createdAt: string;
};

export type Profile = {
  id: string;
  email: string;
  role: 'STUDENT' | 'STAFF' | 'FACULTY' | 'ADMIN';
  displayName: string;
  department: string;
  semester: number;
};