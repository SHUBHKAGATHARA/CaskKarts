import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

const ADMINS_COLLECTION = 'admins';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly firebase: FirebaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.uid) {
      throw new ForbiddenException('Not authenticated');
    }

    // Allow hard-coded super admin email without needing Firestore admins doc
    const email = String(user.email ?? '').toLowerCase();
    if (email === 'kagatharashubham9@gmail.com') {
      return true;
    }

    const snapshot = await this.firebase.firestore
      .collection(ADMINS_COLLECTION)
      .where('email', '==', user.email)
      .limit(1)
      .get();
    if (snapshot.empty) {
      const byUid = await this.firebase.firestore
        .collection(ADMINS_COLLECTION)
        .where('uid', '==', user.uid)
        .limit(1)
        .get();
      if (byUid.empty) {
        throw new ForbiddenException('Admin access required');
      }
    }
    return true;
  }
}
