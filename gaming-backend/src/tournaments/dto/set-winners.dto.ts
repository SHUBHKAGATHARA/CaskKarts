import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class WinnerInputDto {
  @IsOptional()
  @ValidateIf((o: WinnerInputDto) => !o.username)
  @IsString()
  @MinLength(1, { message: 'winner userId must not be empty' })
  userId?: string;

  @IsOptional()
  @ValidateIf((o: WinnerInputDto) => !o.userId)
  @IsString()
  @MinLength(1, { message: 'winner username must not be empty' })
  username?: string;

  @IsNumber()
  @Min(1)
  @Max(100_000_000)
  prizeAmount: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  rank?: number;
}

export class SetWinnersDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => WinnerInputDto)
  winners: WinnerInputDto[];
}
