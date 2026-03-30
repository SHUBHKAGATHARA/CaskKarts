import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminStatusController } from './admin-status.controller';
import { AdminService } from './admin.service';
import { TournamentsModule } from '../tournaments/tournaments.module';
import { DepositsModule } from '../deposits/deposits.module';
import { WithdrawalsModule } from '../withdrawals/withdrawals.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TournamentsModule,
    DepositsModule,
    WithdrawalsModule,
    UsersModule,
  ],
  controllers: [AdminController, AdminStatusController],
  providers: [AdminService],
})
export class AdminModule {}
