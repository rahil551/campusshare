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

export const PROGRAMMES = ['BTECH', 'MTECH', 'PHD'] as const;
export type Programme = (typeof PROGRAMMES)[number];

const title = z.string().trim().min(1).max(200);
const subject = z.string().trim().min(1).max(100);
const courseCode = z.string().trim().min(1).max(20);
// Year of study the material is for: 1st to 4th year.
const year = z.number().int().min(1).max(4);
const fileType = z.enum(['NOTES', 'PAST_PAPER']);
// FACULTY: only faculty, staff and admins of the college (and the owner).
const visibility = z.enum(['PRIVATE', 'FACULTY', 'PUBLIC']);
// Who a PUBLIC file is for. Empty list / null = any programme / any year.
const audienceProgrammes = z.array(z.enum(PROGRAMMES)).max(PROGRAMMES.length);
const audienceYear = z.number().int().min(1).max(5).nullable();
export const createFileSchema = z.object({
  title,
  subject,
  courseCode,
  university: z.string().trim().min(1).max(200),
  year,
  originalName: z.string().trim().min(1).max(255),
  sizeBytes: z.number().int().positive().max(MAX_BYTES),
  mimeType: z.enum(Object.keys(EXTENSIONS) as [MimeType, ...MimeType[]]),
  visibility: visibility.default('PRIVATE'),
  type: fileType.default('NOTES'),
  audienceProgrammes: audienceProgrammes.default([]),
  audienceYear: audienceYear.default(null),
});

export const updateFileSchema = z
  .object({
    title: title.optional(),
    subject: subject.optional(),
    courseCode: courseCode.optional(),
    year: year.optional(),
    type: fileType.optional(),
    visibility: visibility.optional(),
    audienceProgrammes: audienceProgrammes.optional(),
    audienceYear: audienceYear.optional(),
  })
  .strict()
  .refine((input) => Object.keys(input).length > 0, { message: 'Nothing to update' });

export const listPublicSchema = z.object({
  courseCode: courseCode.optional(),
  subject: subject.optional(),
  year: z.coerce.number().int().min(1).max(4).optional(),
  type: fileType.optional(),
});

export const crunchSchema = z.object({ courseCode: courseCode.optional() });

export type CreateFileInput = z.infer<typeof createFileSchema>;
export type UpdateFileInput = z.infer<typeof updateFileSchema>;
export type ListPublicQuery = z.infer<typeof listPublicSchema>;
export type CrunchQuery = z.infer<typeof crunchSchema>;
