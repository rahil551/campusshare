import { z } from 'zod';

const MAX_BYTES = 50 * 1024 * 1024;

export const EXTENSIONS = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
} as const;

type MimeType = keyof typeof EXTENSIONS;

export const createFileSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subject: z.string().trim().min(1).max(100),
  courseCode: z.string().trim().min(1).max(20),
  university: z.string().trim().min(1).max(200),
  year: z.number().int().min(2000).max(2100),
  originalName: z.string().trim().min(1).max(255),
  sizeBytes: z.number().int().positive().max(MAX_BYTES),
  mimeType: z.enum(Object.keys(EXTENSIONS) as [MimeType, ...MimeType[]]),
  visibility: z.enum(['PRIVATE', 'PUBLIC']).default('PRIVATE'),
});

export type CreateFileInput = z.infer<typeof createFileSchema>;

export const listPublicSchema = z.object({
  courseCode: z.string().trim().min(1).max(20).optional(),
  subject: z.string().trim().min(1).max(100).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export type ListPublicQuery = z.infer<typeof listPublicSchema>;