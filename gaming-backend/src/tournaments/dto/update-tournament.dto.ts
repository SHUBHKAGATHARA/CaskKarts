import {
  IsNumber,
  IsString,
  IsOptional,
  Min,
  Max,
  IsBoolean,
  IsUrl,
} from 'class-validator';

export class UpdateTournamentDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  gameName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10_000_000)
  entryFee?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100_000_000)
  prizePool?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100_000)
  maxPlayers?: number;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsUrl()
  bannerImage?: string;

  @IsOptional()
  @IsBoolean()
  roomReleased?: boolean;
}
