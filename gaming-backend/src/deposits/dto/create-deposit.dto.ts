import { IsNumber, IsString, Min, Max, MinLength } from 'class-validator';

export class CreateDepositRequestDto {
  @IsNumber()
  @Min(1)
  @Max(10_000_000)
  amount: number;

  @IsString()
  @MinLength(1, { message: 'screenshotUrl must not be empty' })
  screenshotUrl: string;
}
