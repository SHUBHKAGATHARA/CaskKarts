import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminService } from './admin.service';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from './admin.guard';
import { CreateTournamentDto } from '../tournaments/dto/create-tournament.dto';
import { UpdateTournamentDto } from '../tournaments/dto/update-tournament.dto';
import { RoomCredentialsDto } from '../tournaments/dto/room-credentials.dto';
import { AdjustCoinsDto } from './dto/adjust-coins.dto';
import { SetWinnersDto } from '../tournaments/dto/set-winners.dto';
import { TournamentUploadService } from '../tournaments/tournament-upload.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly tournamentUploadService: TournamentUploadService,
  ) {}

  @Post('tournaments/upload-image')
  @UseInterceptors(FileInterceptor('image'))
  async uploadTournamentImage(
    @CurrentUser('uid') uid: string,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({ maxSize: 8 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /(image\/jpeg|image\/png|image\/webp)/ }),
        ],
      }),
    )
    image: Express.Multer.File,
  ) {
    const imageUrl = await this.tournamentUploadService.uploadImage(uid, image);
    return {
      success: true,
      message: 'Tournament image uploaded',
      data: { imageUrl },
    };
  }

  @Get('users')
  async searchUsers(@Query('q') q?: string, @Query('limit') limit?: string) {
    const users = await this.adminService.searchUsers(
      q ?? '',
      limit ? parseInt(limit, 10) : 20,
    );
    return { success: true, message: 'Users retrieved', data: users };
  }

  @Post('tournaments')
  async createTournament(@Body() dto: CreateTournamentDto) {
    const tournament = await this.adminService.createTournament(dto);
    return { success: true, message: 'Tournament created', data: tournament };
  }

  @Put('tournaments/:id')
  async updateTournament(
    @Param('id') id: string,
    @Body() dto: UpdateTournamentDto,
  ) {
    const tournament = await this.adminService.updateTournament(id, dto);
    return { success: true, message: 'Tournament updated', data: tournament };
  }

  @Post('tournaments/:id/cancel')
  async cancelTournament(@Param('id') id: string) {
    const tournament = await this.adminService.cancelTournament(id);
    return { success: true, message: 'Tournament cancelled', data: tournament };
  }

  @Delete('tournaments/:id')
  async deleteTournament(@Param('id') id: string) {
    await this.adminService.deleteTournament(id);
    return { success: true, message: 'Tournament deleted', data: null };
  }

  @Put('tournaments/:id/room')
  async setRoomCredentials(
    @Param('id') id: string,
    @Body() dto: RoomCredentialsDto,
  ) {
    const tournament = await this.adminService.setRoomCredentials(id, dto);
    return { success: true, message: 'Room credentials set', data: tournament };
  }

  @Post('tournaments/:id/release-room')
  async releaseRoom(@Param('id') id: string) {
    const tournament = await this.adminService.releaseRoom(id);
    return {
      success: true,
      message: 'Room details released for participants',
      data: tournament,
    };
  }

  @Post('tournaments/:id/winners')
  async setWinners(
    @Param('id') id: string,
    @Body() dto: SetWinnersDto,
  ) {
    const result = await this.adminService.awardWinners(id, dto);
    return {
      success: true,
      message: 'Winner rewards distributed',
      data: result,
    };
  }

  @Post('deposits/:depositId/approve')
  async approveDeposit(@Param('depositId') depositId: string) {
    await this.adminService.approveDeposit(depositId);
    return { success: true, message: 'Deposit approved', data: null };
  }

  @Get('deposits')
  async listDeposits(@Query('status') status?: string, @Query('limit') limit?: string) {
    const items = await this.adminService.listDeposits(
      status,
      limit ? parseInt(limit, 10) : 100,
    );
    return { success: true, message: 'Deposit requests', data: items };
  }

  @Post('deposits/:depositId/reject')
  async rejectDeposit(@Param('depositId') depositId: string) {
    await this.adminService.rejectDeposit(depositId);
    return { success: true, message: 'Deposit rejected', data: null };
  }

  @Post('withdrawals/:withdrawId/approve')
  async approveWithdraw(
    @Param('withdrawId') withdrawId: string,
    @Body('adminRemark') adminRemark?: string,
  ) {
    await this.adminService.approveWithdraw(withdrawId, adminRemark);
    return { success: true, message: 'Withdrawal approved', data: null };
  }

  @Get('withdrawals')
  async listWithdrawals(@Query('status') status?: string, @Query('limit') limit?: string) {
    const items = await this.adminService.listWithdrawals(
      status,
      limit ? parseInt(limit, 10) : 100,
    );
    return { success: true, message: 'Withdraw requests', data: items };
  }

  @Post('withdrawals/:withdrawId/reject')
  async rejectWithdraw(
    @Param('withdrawId') withdrawId: string,
    @Body('adminRemark') adminRemark?: string,
  ) {
    await this.adminService.rejectWithdraw(withdrawId, adminRemark);
    return { success: true, message: 'Withdrawal rejected', data: null };
  }

  @Post('users/adjust-coins')
  async adjustCoins(@Body() dto: AdjustCoinsDto) {
    const user = await this.adminService.adjustUserCoins(dto);
    return { success: true, message: 'Coins adjusted', data: user };
  }

  @Patch('users/:userId/ban')
  async banUser(@Param('userId') userId: string) {
    await this.adminService.banUser(userId);
    return { success: true, message: 'User banned', data: null };
  }

  @Patch('users/:userId/unban')
  async unbanUser(@Param('userId') userId: string) {
    await this.adminService.unbanUser(userId);
    return { success: true, message: 'User unbanned', data: null };
  }

  @Get('analytics')
  async analytics() {
    const data = await this.adminService.getAnalytics();
    return { success: true, message: 'Platform analytics', data };
  }
}
