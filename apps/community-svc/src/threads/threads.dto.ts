import { IsIn, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export const THREAD_KINDS = ['DISCUSSION', 'ANNOUNCEMENT'] as const;
export type ThreadKind = (typeof THREAD_KINDS)[number];

export const COURSE_CODE = /^[A-Za-z0-9-]{2,20}$/;

export class ListThreadsQuery {
  @IsOptional() @IsIn(THREAD_KINDS) kind?: ThreadKind;
  @IsOptional() @Matches(COURSE_CODE) courseCode?: string;
  @IsOptional() @IsUUID() cursor?: string;
}

export class CreateThreadDto {
  @IsIn(THREAD_KINDS) kind!: ThreadKind;
  @IsOptional() @Matches(COURSE_CODE, { message: 'courseCode looks wrong, e.g. CS301' }) courseCode?: string;
  @IsString() @Length(3, 150) title!: string;
  @IsString() @Length(1, 5000) body!: string;
}

export class ReplyDto {
  @IsString() @Length(1, 3000) body!: string;
}
