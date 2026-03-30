import { Module } from '@nestjs/common';
import { TournamentsController } from './tournaments.controller';
import { TournamentsService } from './tournaments.service';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TournamentUploadService } from './tournament-upload.service';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [TournamentsController],
  providers: [TournamentsService, TournamentUploadService],
  exports: [TournamentsService, TournamentUploadService],
})
export class TournamentsModule {}
