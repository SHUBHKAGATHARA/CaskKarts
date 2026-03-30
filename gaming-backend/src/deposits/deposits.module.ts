import { Module } from '@nestjs/common';
import {
  DepositsController,
  DepositInstructionsController,
} from './deposits.controller';
import { DepositsService } from './deposits.service';
import { DepositUploadService } from './deposit-upload.service';
import { DepositInstructionsService } from './deposit-instructions.service';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [DepositsController, DepositInstructionsController],
  providers: [
    DepositsService,
    DepositUploadService,
    DepositInstructionsService,
  ],
  exports: [DepositsService],
})
export class DepositsModule {}
