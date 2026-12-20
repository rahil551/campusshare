import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';

export const PROGRAMMES = ['BTECH', 'MTECH', 'PHD'] as const;
export type Programme = (typeof PROGRAMMES)[number];

export class UpdateProfileDto {
  @IsString() @Length(1, 60) displayName!: string;
  @IsString() @MaxLength(80) department!: string;
  @IsOptional() @IsString() @MaxLength(80) branch?: string | null;
  @IsOptional() @IsIn(PROGRAMMES) programme?: Programme | null;
  @IsOptional() @IsInt() @Min(1) @Max(10) semester?: number | null;
}

export class BatchDto {
  @IsArray() @ArrayMaxSize(100) @IsUUID('all', { each: true }) ids!: string[];
}
