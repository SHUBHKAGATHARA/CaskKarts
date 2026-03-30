import { IsString } from 'class-validator';

export class RoomCredentialsDto {
  @IsString()
  roomId: string;

  @IsString()
  roomPassword: string;
}
