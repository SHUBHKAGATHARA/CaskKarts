import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { NotificationsService } from '../notifications/notifications.service';

const DEPOSIT_REQUESTS_COLLECTION = 'depositRequests';
const USERS_COLLECTION = 'users';
const WALLET_TX_COLLECTION = 'walletTransactions';

@Injectable()
export class DepositsService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly notifications: NotificationsService,
  ) {}

  async createDepositRequest(
    userId: string,
    amount: number,
    screenshotUrl: string,
  ): Promise<{ depositId: string }> {
    const ref = this.firebase.firestore.collection(DEPOSIT_REQUESTS_COLLECTION).doc();
    await ref.set({
      depositId: ref.id,
      userId,
      amount,
      screenshotUrl,
      status: 'pending',
      createdAt: new Date(),
    });
    return { depositId: ref.id };
  }

  async getMyDeposits(userId: string): Promise<Array<Record<string, unknown>>> {
    const snapshot = await this.firebase.firestore
      .collection(DEPOSIT_REQUESTS_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async listDepositRequests(status?: string, limit = 100) {
    const safeLimit = Math.min(200, Math.max(1, limit));
    let q: FirebaseFirestore.Query = this.firebase.firestore
      .collection(DEPOSIT_REQUESTS_COLLECTION)
      .orderBy('createdAt', 'desc');
    if (status) {
      q = q.where('status', '==', status);
    }
    const snapshot = await q.limit(safeLimit).get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async approveDeposit(depositId: string): Promise<void> {
    const depositRef = this.firebase.firestore
      .collection(DEPOSIT_REQUESTS_COLLECTION)
      .doc(depositId);
    const userRef = this.firebase.firestore.collection(USERS_COLLECTION);
    const walletTxRef = this.firebase.firestore.collection(WALLET_TX_COLLECTION).doc();

    await this.firebase.firestore.runTransaction(async (transaction) => {
      const depositDoc = await transaction.get(depositRef);
      if (!depositDoc.exists) {
        throw new NotFoundException('Deposit request not found');
      }
      const data = depositDoc.data()!;
      if (data.status !== 'pending') {
        throw new BadRequestException('Deposit already processed');
      }
      const userId = data.userId;
      const amount = Number(data.amount ?? 0);
      if (amount <= 0) {
        throw new BadRequestException('Invalid deposit amount');
      }
      const userDocRef = userRef.doc(userId);
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new NotFoundException('User not found');
      }
      const currentCoins = Number(userDoc.data()?.coins ?? 0);
      transaction.update(depositRef, {
        status: 'approved',
        processedAt: new Date(),
      });
      transaction.update(userDocRef, { coins: currentCoins + amount });
      transaction.set(walletTxRef, {
        transactionId: walletTxRef.id,
        userId,
        type: 'deposit',
        amount,
        status: 'completed',
        referenceId: depositId,
        createdAt: new Date(),
      });
    });

    // Best-effort notification (outside transaction)
    try {
      const depositDoc = await depositRef.get();
      const data = depositDoc.data();
      const userId = data?.userId as string | undefined;
      const amount = Number(data?.amount ?? 0);
      if (userId) {
        const userDoc = await this.firebase.firestore
          .collection(USERS_COLLECTION)
          .doc(userId)
          .get();
        const token = userDoc.exists ? (userDoc.data()?.fcmToken as string | undefined) : undefined;
        if (token) {
          await this.notifications.sendDepositApproved(token, amount, userId);
        } else {
          await this.notifications.createInAppNotification(
            userId,
            'Deposit Approved',
            `Your deposit of ${amount} coins has been approved.`,
            'deposit_approved',
            { amount: String(amount) },
          );
        }
      }
    } catch {
      // ignore
    }
  }

  async rejectDeposit(depositId: string): Promise<void> {
    const ref = this.firebase.firestore
      .collection(DEPOSIT_REQUESTS_COLLECTION)
      .doc(depositId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Deposit request not found');
    }
    const data = doc.data()!;
    if (data.status !== 'pending') {
      throw new BadRequestException('Deposit already processed');
    }
    await ref.update({ status: 'rejected', processedAt: new Date() });
  }
}
