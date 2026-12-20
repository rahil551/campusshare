import { IsIn, IsISO8601, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { COURSE_CODE } from '../threads/threads.dto.js';

export const EVENT_KINDS = ['OFFICIAL', 'PERSONAL'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export class ListEventsQuery {
  @IsISO8601() from!: string;
  @IsISO8601() to!: string;
}

export class CreateEventDto {
  @IsIn(EVENT_KINDS) kind!: EventKind;
  @IsString() @Length(2, 150) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(150) location?: string;
  @IsOptional() @Matches(COURSE_CODE) courseCode?: string;
  @IsISO8601() startsAt!: string;
  @IsISO8601() endsAt!: string;
}

export class UpdateEventDto {
  @IsOptional() @IsString() @Length(2, 150) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(150) location?: string;
  @IsOptional() @Matches(COURSE_CODE) courseCode?: string;
  @IsOptional() @IsISO8601() startsAt?: string;
  @IsOptional() @IsISO8601() endsAt?: string;
}
