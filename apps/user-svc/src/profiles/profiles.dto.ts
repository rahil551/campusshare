import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const PROGRAMMES = ['BTECH', 'MTECH', 'PHD'] as const;
export type Programme = (typeof PROGRAMMES)[number];

export class UpdateProfileDto {
  @IsString() @Length(1, 60) displayName!: string;
  @IsString() @MaxLength(80) department!: string;
  // Students
  @IsOptional() @IsIn(PROGRAMMES) programme?: Programme | null;
  @IsOptional() @IsInt() @Min(1) @Max(10) semester?: number | null;
  // Faculty, staff and admins
  @IsOptional() @IsString() @MaxLength(80) designation?: string | null;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @Matches(/^[A-Za-z]{2,4}\d{3}$/, { each: true, message: 'Use course codes like CS301' })
  courses?: string[];
}

export class BatchDto {
  @IsArray() @ArrayMaxSize(100) @IsUUID('all', { each: true }) ids!: string[];
}
