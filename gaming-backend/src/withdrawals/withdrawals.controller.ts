import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { WithdrawalsService } from './withdrawals.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { CreateWithdrawRequestDto } from './dto/create-withdraw.dto';
import { ensureActiveUser } from '../common/helpers/user.helper';

@Controller('withdraw-request')
export class WithdrawalsController {
  constructor(
    private readonly withdrawalsService: WithdrawalsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  async createWithdrawRequest(
    @CurrentUser('uid') uid: string,
    @Body() dto: CreateWithdrawRequestDto,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const result = await this.withdrawalsService.createWithdrawRequest(
      user.userId,
      dto,
    );
    return { success: true, message: 'Withdraw request submitted', data: result };
  }

  @Get()
  @UseGuards(AuthGuard)
  async getMyWithdrawals(@CurrentUser('uid') uid: string) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const withdrawals = await this.withdrawalsService.getMyWithdrawals(
      user.userId,
    );
    return {
      success: true,
      message: 'Withdraw requests',
      data: withdrawals,
    };
  }
}
