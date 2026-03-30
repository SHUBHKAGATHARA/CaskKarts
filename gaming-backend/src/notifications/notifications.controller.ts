import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FirebaseService } from '../firebase/firebase.service';
import { RegisterFcmTokenDto } from './dto/register-token.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get()
  @UseGuards(AuthGuard)
  async list(
    @CurrentUser('uid') uid: string,
    @Query('limit') limit?: string,
  ) {
    const rawLimit = limit ? parseInt(limit, 10) : 50;
    const data = await this.notificationsService.getUserNotifications(
      uid,
      Number.isNaN(rawLimit) ? 50 : rawLimit,
    );
    return { success: true, message: 'Notifications', data };
  }

  @Post('token')
  @UseGuards(AuthGuard)
  async registerToken(
    @CurrentUser('uid') uid: string,
    @Body() dto: RegisterFcmTokenDto,
  ) {
    const userRef = this.firebase.firestore.collection('users').doc(uid);
    await userRef.set({ fcmToken: dto.token }, { merge: true });
    await this.notificationsService.subscribeTokenToTopic(dto.token, 'all_users');
    return { success: true, message: 'Token registered', data: null };
  }
}

