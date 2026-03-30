import { IsNumber, IsString, MinLength, Min, Max } from 'class-validator';

export class AdjustCoinsDto {
  @IsString()
  @MinLength(1, { message: 'userId must not be empty' })
  userId: string;

  @IsNumber()
  @Min(1)
  @Max(100_000_000)
  amount: number;

  @IsString()
  @MinLength(1, { message: 'reason must not be empty' })
  reason: string;
}
