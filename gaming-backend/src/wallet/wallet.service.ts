import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { UsersService } from '../users/users.service';

const WALLET_TX_COLLECTION = 'walletTransactions';

@Injectable()
export class WalletService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly usersService: UsersService,
  ) {}

  async getBalance(userId: string): Promise<number> {
    return this.usersService.getBalance(userId);
  }

  private toDateMs(value: unknown): number {
    if (!value) return 0;
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string' || typeof value === 'number') {
      const ms = new Date(value).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    }
    if (
      typeof value === 'object' &&
      value !== null &&
      'toDate' in (value as Record<string, unknown>) &&
      typeof (value as { toDate: () => Date }).toDate === 'function'
    ) {
      try {
        return (value as { toDate: () => Date }).toDate().getTime();
      } catch {
        return 0;
      }
    }
    if (
      typeof value === 'object' &&
      value !== null &&
      '_seconds' in (value as Record<string, unknown>)
    ) {
      const seconds = Number(
        (value as { _seconds?: unknown; seconds?: unknown })._seconds ??
          (value as { _seconds?: unknown; seconds?: unknown }).seconds ??
          0,
      );
      return Number.isFinite(seconds) ? seconds * 1000 : 0;
    }
    return 0;
  }

  private toIsoString(value: unknown): string {
    const ms = this.toDateMs(value);
    return ms > 0 ? new Date(ms).toISOString() : new Date(0).toISOString();
  }

  async getSummary(
    userId: string,
  ): Promise<{ totalDeposited: number; totalWithdrawn: number }> {
    const snapshot = await this.firebase.firestore
      .collection(WALLET_TX_COLLECTION)
      .where('userId', '==', userId)
      .get();

    let totalDeposited = 0;
    let totalWithdrawn = 0;
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const type = String(data.type ?? '');
      const status = String(data.status ?? '');
      const amount = Number(data.amount ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      if (type === 'deposit' && status === 'completed') {
        totalDeposited += amount;
      } else if (type === 'withdraw' && status === 'completed') {
        totalWithdrawn += amount;
      }
    }

    return { totalDeposited, totalWithdrawn };
  }

  async getTransactions(
    userId: string,
    limit = 50,
  ): Promise<Array<Record<string, unknown>>> {
    const snapshot = await this.firebase.firestore
      .collection(WALLET_TX_COLLECTION)
      .where('userId', '==', userId)
      .get();

    const rows = snapshot.docs.map((doc) => {
      const d = doc.data();
      return {
        transactionId: doc.id,
        userId: d.userId,
        type: d.type,
        amount: d.amount,
        status: d.status,
        referenceId: d.referenceId,
        createdAt: this.toIsoString(d.createdAt),
      };
    });

    rows.sort(
      (a, b) =>
        this.toDateMs(b.createdAt) - this.toDateMs(a.createdAt),
    );

    return rows.slice(0, limit);
  }
}
