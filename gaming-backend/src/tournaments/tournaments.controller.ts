import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TournamentsService } from './tournaments.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { JoinTournamentDto } from './dto/join-tournament.dto';
import { ensureActiveUser } from '../common/helpers/user.helper';

@Controller('tournaments')
export class TournamentsController {
  constructor(
    private readonly tournamentsService: TournamentsService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  async getTournaments(@Query('status') status?: string) {
    const tournaments = await this.tournamentsService.findAll(status);
    const data = tournaments.map((t) => ({
      ...t,
      roomId: undefined,
      roomPassword: undefined,
    }));
    return { success: true, message: 'Tournaments retrieved', data };
  }

  @Get('my/list')
  @UseGuards(AuthGuard)
  async getMyTournaments(@CurrentUser('uid') uid: string) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const tournaments = await this.tournamentsService.getMyTournaments(user.userId);
    const data = tournaments.map((t) => {
      const { roomId, roomPassword, ...rest } = t;
      return rest;
    });
    return { success: true, message: 'My tournaments', data };
  }

  @Get('match-room/:tournamentId')
  @UseGuards(AuthGuard)
  async getMatchRoom(
    @CurrentUser('uid') uid: string,
    @Param('tournamentId') tournamentId: string,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const room = await this.tournamentsService.getMatchRoom(
      user.userId,
      tournamentId,
    );
    return { success: true, message: 'Room details', data: room };
  }

  @Post('join')
  @UseGuards(AuthGuard)
  async joinTournament(
    @CurrentUser('uid') uid: string,
    @Body() dto: JoinTournamentDto,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const result = await this.tournamentsService.joinTournament(
      user.userId,
      dto.tournamentId,
      dto.gameAccountName,
    );
    return { success: true, message: 'Joined tournament', data: result };
  }

  @Get(':id')
  async getTournament(@Param('id') id: string) {
    const tournament = await this.tournamentsService.findOne(id);
    const { roomId, roomPassword, ...rest } = tournament;
    return {
      success: true,
      message: 'Tournament retrieved',
      data: rest,
    };
  }
}
