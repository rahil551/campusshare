import { IsIn, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';

export const CATEGORIES = ['HACKATHON', 'RESEARCH', 'SPORTS', 'INTERNSHIP', 'PROJECT', 'CULTURAL'] as const;
export type Category = (typeof CATEGORIES)[number];

export const REACTIONS = { LOVE: 'LOVE', FIRE: 'FIRE', STAR: 'STAR', CHEER: 'CHEER' } as const;
export type ReactionKind = keyof typeof REACTIONS;

export class ListAchievementsQuery {
  @IsOptional() @IsUUID() cursor?: string;
  @IsOptional() @IsIn(CATEGORIES) category?: Category;
}

export class CreateAchievementDto {
  @IsIn(CATEGORIES) category!: Category;
  @IsString() @Length(3, 120) title!: string;
  @IsOptional() @IsString() @MaxLength(1000) detail?: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'achievedOn must be YYYY-MM-DD' }) achievedOn!: string;
}
