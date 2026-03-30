import {
  IsNumber,
  IsString,
  Min,
  Max,
  IsOptional,
  IsBoolean,
  IsUrl,
} from 'class-validator';

export class CreateTournamentDto {
  @IsString()
  title: string;

  @IsString()
  gameName: string;

  @IsNumber()
  @Min(0)
  @Max(10_000_000)
  entryFee: number;

  @IsNumber()
  @Min(0)
  @Max(100_000_000)
  prizePool: number;

  @IsNumber()
  @Min(1)
  @Max(100_000)
  maxPlayers: number;

  @IsString()
  startTime: string; // ISO date string

  @IsOptional()
  @IsUrl()
  bannerImage?: string;

  @IsOptional()
  @IsBoolean()
  roomReleased?: boolean;
}
