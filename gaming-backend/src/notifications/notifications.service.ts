import { Injectable, Logger } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

const NOTIFICATIONS_COLLECTION = 'notifications';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly firebase: FirebaseService) {}

  async createInAppNotification(
    userId: string,
    title: string,
    message: string,
    type:
      | 'tournament_joined'
      | 'tournament_starting'
      | 'new_tournament'
      | 'room_details'
      | 'deposit_approved'
      | 'withdrawal_approved'
      | 'prize_won',
    data?: Record<string, string>,
  ): Promise<void> {
    try {
      const ref = this.firebase.firestore.collection(NOTIFICATIONS_COLLECTION).doc();
      await ref.set({
        notificationId: ref.id,
        userId,
        title,
        message,
        type,
        data: data ?? {},
        isRead: false,
        createdAt: new Date(),
      });
    } catch (err) {
      this.logger.warn(`Notification persistence failed: ${err}`);
    }
  }

  async createGlobalNotification(
    title: string,
    message: string,
    type: 'new_tournament' | 'tournament_starting' | 'room_details',
    data?: Record<string, string>,
  ): Promise<void> {
    return this.createInAppNotification('*', title, message, type, data);
  }

  async sendToToken(
    token: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<string | null> {
    try {
      const message: import('firebase-admin').messaging.Message = {
        token,
        notification: { title, body },
        data: data ?? {},
      };
      const messageId = await this.firebase.messaging.send(message);
      this.logger.log(`FCM sent: ${messageId}`);
      return messageId;
    } catch (err) {
      this.logger.warn(`FCM send failed: ${err}`);
      return null;
    }
  }

  async sendToTopic(
    topic: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<string | null> {
    try {
      const message: import('firebase-admin').messaging.Message = {
        topic,
        notification: { title, body },
        data: data ?? {},
      };
      const messageId = await this.firebase.messaging.send(message);
      this.logger.log(`FCM topic sent: ${messageId}`);
      return messageId;
    } catch (err) {
      this.logger.warn(`FCM topic send failed: ${err}`);
      return null;
    }
  }

  async sendTournamentStarting(tournamentId: string, title: string): Promise<void> {
    await this.sendToTopic(
      `tournament_${tournamentId}`,
      'Tournament Starting',
      `${title} is about to start. Get ready!`,
      { type: 'tournament_starting', tournamentId },
    );
  }

  async subscribeTokenToTopic(token: string, topic: string): Promise<void> {
    try {
      await this.firebase.messaging.subscribeToTopic(token, topic);
    } catch (err) {
      this.logger.warn(`FCM subscribe failed: ${err}`);
    }
  }

  async sendRoomDetailsAvailable(
    tournamentId: string,
    userIds?: string[],
  ): Promise<void> {
    if (userIds?.length) {
      await Promise.all(
        userIds.map((userId) =>
          this.createInAppNotification(
            userId,
            'Room Details Available',
            'Match room ID and password are now available. Check your tournament.',
            'room_details',
            { tournamentId },
          ),
        ),
      );
    }
    await this.sendToTopic(
      `tournament_${tournamentId}`,
      'Room Details Available',
      'Match room ID and password are now available. Check your tournament.',
      { type: 'room_details', tournamentId },
    );
  }

  async sendTournamentJoined(
    fcmToken: string,
    tournamentTitle: string,
    tournamentId: string,
    userId?: string,
  ): Promise<void> {
    const title = 'Tournament Joined';
    const body = `You joined ${tournamentTitle} successfully.`;
    if (userId) {
      await this.createInAppNotification(userId, title, body, 'tournament_joined', {
        tournamentId,
      });
    }
    await this.sendToToken(
      fcmToken,
      title,
      body,
      { type: 'tournament_joined', tournamentId },
    );
  }

  async sendDepositApproved(
    fcmToken: string,
    amount: number,
    userId?: string,
  ): Promise<void> {
    const title = 'Deposit Approved';
    const body = `Your deposit of ${amount} coins has been approved.`;
    if (userId) {
      await this.createInAppNotification(userId, title, body, 'deposit_approved', {
        amount: String(amount),
      });
    }
    await this.sendToToken(
      fcmToken,
      title,
      body,
      { type: 'deposit_approved', amount: String(amount) },
    );
  }

  async sendWithdrawalApproved(
    fcmToken: string,
    amount: number,
    userId?: string,
  ): Promise<void> {
    const title = 'Withdrawal Approved';
    const body = `Your withdrawal of ${amount} coins has been processed.`;
    if (userId) {
      await this.createInAppNotification(
        userId,
        title,
        body,
        'withdrawal_approved',
        { amount: String(amount) },
      );
    }
    await this.sendToToken(
      fcmToken,
      title,
      body,
      { type: 'withdrawal_approved', amount: String(amount) },
    );
  }

  async sendPrizeWon(
    fcmToken: string,
    tournamentTitle: string,
    amount: number,
    tournamentId: string,
    userId?: string,
  ): Promise<void> {
    const title = 'Prize Won';
    const body = `You won ${amount} coins in ${tournamentTitle}.`;
    if (userId) {
      await this.createInAppNotification(userId, title, body, 'prize_won', {
        tournamentId,
        amount: String(amount),
      });
    }
    await this.sendToToken(fcmToken, title, body, {
      type: 'prize_won',
      tournamentId,
      amount: String(amount),
    });
  }

  async getUserNotifications(userId: string, limit = 50) {
    const safeLimit = Math.min(200, Math.max(1, limit));
    const [userSnapshot, globalSnapshot] = await Promise.all([
      this.firebase.firestore
        .collection(NOTIFICATIONS_COLLECTION)
        .where('userId', '==', userId)
        .get(),
      this.firebase.firestore
        .collection(NOTIFICATIONS_COLLECTION)
        .where('userId', '==', '*')
        .get(),
    ]);

    const allDocs = [...userSnapshot.docs, ...globalSnapshot.docs];
    const rows = allDocs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    const toMs = (value: unknown): number => {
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
    };

    rows.sort((a, b) => toMs((b as { createdAt?: unknown }).createdAt) - toMs((a as { createdAt?: unknown }).createdAt));

    return rows.slice(0, safeLimit);
  }
}
