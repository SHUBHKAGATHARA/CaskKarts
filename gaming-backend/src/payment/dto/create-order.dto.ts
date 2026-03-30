import { IsNumber, IsString, IsNotEmpty, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderDto {
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(10_000_000)
  amount: number;

  @IsString()
  @IsNotEmpty()
  userId: string;
}
