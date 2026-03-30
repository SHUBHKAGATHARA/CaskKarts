import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateWithdrawRequestDto } from './dto/create-withdraw.dto';
import { NotificationsService } from '../notifications/notifications.service';

const WITHDRAW_REQUESTS_COLLECTION = 'withdrawRequests';
const USERS_COLLECTION = 'users';
const WALLET_TX_COLLECTION = 'walletTransactions';

@Injectable()
export class WithdrawalsService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly notifications: NotificationsService,
  ) {}

  async createWithdrawRequest(
    userId: string,
    dto: CreateWithdrawRequestDto,
  ): Promise<{ withdrawId: string }> {
    const userRef = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
      throw new NotFoundException('User not found');
    }
    const userCoins = Number(userDoc.data()?.coins ?? 0);
    if (userCoins < dto.coins) {
      throw new BadRequestException('Insufficient balance');
    }

    const ref = this.firebase.firestore.collection(WITHDRAW_REQUESTS_COLLECTION).doc();
    const amount = dto.coins; // 1 coin = ₹1
    await ref.set({
      withdrawId: ref.id,
      userId,
      coins: dto.coins,
      amount,
      upiId: dto.upiId,
      status: 'pending',
      adminRemark: null,
      createdAt: new Date(),
    });
    return { withdrawId: ref.id };
  }

  async getMyWithdrawals(userId: string): Promise<Array<Record<string, unknown>>> {
    const snapshot = await this.firebase.firestore
      .collection(WITHDRAW_REQUESTS_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async listWithdrawRequests(status?: string, limit = 100) {
    const safeLimit = Math.min(200, Math.max(1, limit));
    let q: FirebaseFirestore.Query = this.firebase.firestore
      .collection(WITHDRAW_REQUESTS_COLLECTION)
      .orderBy('createdAt', 'desc');
    if (status) {
      q = q.where('status', '==', status);
    }
    const snapshot = await q.limit(safeLimit).get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async approveWithdraw(
    withdrawId: string,
    adminRemark?: string,
  ): Promise<void> {
    const withdrawRef = this.firebase.firestore
      .collection(WITHDRAW_REQUESTS_COLLECTION)
      .doc(withdrawId);
    const userRef = this.firebase.firestore.collection(USERS_COLLECTION);
    const walletTxRef = this.firebase.firestore.collection(WALLET_TX_COLLECTION).doc();

    await this.firebase.firestore.runTransaction(async (transaction) => {
      const withdrawDoc = await transaction.get(withdrawRef);
      if (!withdrawDoc.exists) {
        throw new NotFoundException('Withdraw request not found');
      }
      const data = withdrawDoc.data()!;
      if (data.status !== 'pending') {
        throw new BadRequestException('Withdraw already processed');
      }
      const userId = data.userId;
      const coins = Number(data.coins ?? 0);
      if (coins <= 0) {
        throw new BadRequestException('Invalid withdrawal amount');
      }
      const userDocRef = userRef.doc(userId);
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new NotFoundException('User not found');
      }
      const currentCoins = Number(userDoc.data()?.coins ?? 0);
      if (currentCoins < coins) {
        throw new BadRequestException('User has insufficient balance');
      }
      transaction.update(withdrawRef, {
        status: 'approved',
        adminRemark: adminRemark ?? null,
        processedAt: new Date(),
      });
      transaction.update(userDocRef, { coins: currentCoins - coins });
      transaction.set(walletTxRef, {
        transactionId: walletTxRef.id,
        userId,
        type: 'withdraw',
        amount: coins,
        status: 'completed',
        referenceId: withdrawId,
        createdAt: new Date(),
      });
    });

    // Best-effort notification (outside transaction)
    try {
      const withdrawDoc = await withdrawRef.get();
      const data = withdrawDoc.data();
      const userId = data?.userId as string | undefined;
      const amount = Number(data?.amount ?? data?.coins ?? 0);
      if (userId) {
        const userDoc = await this.firebase.firestore
          .collection(USERS_COLLECTION)
          .doc(userId)
          .get();
        const token = userDoc.exists ? (userDoc.data()?.fcmToken as string | undefined) : undefined;
        if (token) {
          await this.notifications.sendWithdrawalApproved(token, amount, userId);
        } else {
          await this.notifications.createInAppNotification(
            userId,
            'Withdrawal Approved',
            `Your withdrawal of ${amount} coins has been processed.`,
            'withdrawal_approved',
            { amount: String(amount) },
          );
        }
      }
    } catch {
      // ignore
    }
  }

  async rejectWithdraw(
    withdrawId: string,
    adminRemark?: string,
  ): Promise<void> {
    const ref = this.firebase.firestore
      .collection(WITHDRAW_REQUESTS_COLLECTION)
      .doc(withdrawId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Withdraw request not found');
    }
    const data = doc.data()!;
    if (data.status !== 'pending') {
      throw new BadRequestException('Withdraw already processed');
    }
    await ref.update({
      status: 'rejected',
      adminRemark: adminRemark ?? null,
      processedAt: new Date(),
    });
  }
}
