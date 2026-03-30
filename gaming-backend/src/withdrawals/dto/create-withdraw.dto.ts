import { IsNumber, IsString, Min, Max, MinLength } from 'class-validator';

export class CreateWithdrawRequestDto {
  @IsNumber()
  @Min(1)
  @Max(10_000_000)
  coins: number;

  @IsString()
  @MinLength(1, { message: 'upiId must not be empty' })
  upiId: string;
}
