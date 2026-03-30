import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { ensureActiveUser } from '../common/helpers/user.helper';

@Controller('wallet')
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  @UseGuards(AuthGuard)
  async getWallet(@CurrentUser('uid') uid: string) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const balance = await this.walletService.getBalance(user.userId);
    const summary = await this.walletService.getSummary(user.userId);
    return {
      success: true,
      message: 'Wallet retrieved',
      data: { balance, userId: user.userId, ...summary },
    };
  }

  @Get('transactions')
  @UseGuards(AuthGuard)
  async getTransactions(
    @CurrentUser('uid') uid: string,
    @Query('limit') limit?: string,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const rawLimit = limit ? parseInt(limit, 10) : 50;
    const safeLimit = Number.isNaN(rawLimit)
      ? 50
      : Math.min(100, Math.max(1, rawLimit));
    const transactions = await this.walletService.getTransactions(
      user.userId,
      safeLimit,
    );
    return {
      success: true,
      message: 'Transactions retrieved',
      data: transactions,
    };
  }
}
