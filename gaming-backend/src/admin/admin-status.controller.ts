import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FirebaseService } from '../firebase/firebase.service';

const ADMINS_COLLECTION = 'admins';

@Controller('admin')
export class AdminStatusController {
  constructor(private readonly firebase: FirebaseService) {}

  @Get('me')
  @UseGuards(AuthGuard)
  async me(@CurrentUser('uid') uid: string, @CurrentUser('email') email?: string) {
    const byEmail =
      email &&
      (await this.firebase.firestore
        .collection(ADMINS_COLLECTION)
        .where('email', '==', email)
        .limit(1)
        .get());
    if (byEmail && !byEmail.empty) {
      return { success: true, message: 'Admin', data: { isAdmin: true } };
    }
    const byUid = await this.firebase.firestore
      .collection(ADMINS_COLLECTION)
      .where('uid', '==', uid)
      .limit(1)
      .get();
    return {
      success: true,
      message: 'Role resolved',
      data: { isAdmin: !byUid.empty },
    };
  }
}

