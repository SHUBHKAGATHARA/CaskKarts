import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class JoinTournamentDto {
  @IsString()
  tournamentId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  gameAccountName: string;
}
