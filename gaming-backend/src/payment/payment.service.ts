import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Razorpay from 'razorpay';
import { FirebaseService } from '../firebase/firebase.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { generateRazorpaySignature, safeCompare } from './razorpay.util';

const PAYMENT_TX_COLLECTION = 'paymentTransactions';
const USERS_COLLECTION = 'users';
const WALLET_TX_COLLECTION = 'walletTransactions';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly razorpay: Razorpay;
  private readonly keySecret: string;

  constructor(
    private readonly config: ConfigService,
    private readonly firebase: FirebaseService,
    private readonly usersService: UsersService,
    private readonly notifications: NotificationsService,
  ) {
    const keyId = this.config.getOrThrow<string>('RAZORPAY_KEY_ID');
    this.keySecret = this.config.getOrThrow<string>('RAZORPAY_KEY_SECRET');

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: this.keySecret,
    });

    this.logger.log('PaymentService initialized with Razorpay');
  }

  // ─── Create Order ─────────────────────────────────────────────────────────

  async createOrder(
    dto: CreateOrderDto,
    requestingUid: string,
  ): Promise<{ orderId: string; amount: number; currency: string }> {
    // Always use the authenticated user's UID — never trust frontend userId blindly
    const userId = requestingUid;

    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.status === 'banned') {
      throw new BadRequestException('Account is banned');
    }

    const amountInPaise = Math.round(dto.amount * 100);
    const currency = 'INR';

    let razorpayOrder: { id: string; amount: number; currency: string };
    try {
      razorpayOrder = (await this.razorpay.orders.create({
        amount: amountInPaise,
        currency,
        payment_capture: true,
      } as Parameters<typeof this.razorpay.orders.create>[0])) as {
        id: string;
        amount: number;
        currency: string;
      };
    } catch (err) {
      this.logger.error('Razorpay order creation failed', err);
      throw new InternalServerErrorException('Payment gateway error');
    }

    // Persist a pending payment transaction
    const txRef = this.firebase.firestore.collection(PAYMENT_TX_COLLECTION).doc();
    await txRef.set({
      transactionId: txRef.id,
      userId,
      amount: dto.amount,
      status: 'Pending',
      type: 'Deposit',
      razorpayOrderId: razorpayOrder.id,
      razorpayPaymentId: null,
      createdAt: new Date(),
    });

    this.logger.log(
      `Order created: ${razorpayOrder.id} | user: ${userId} | amount: ${dto.amount}`,
    );

    return {
      orderId: razorpayOrder.id,
      amount: amountInPaise,
      currency,
    };
  }

  // ─── Verify Payment ───────────────────────────────────────────────────────

  async verifyPayment(
    dto: VerifyPaymentDto,
    requestingUid: string,
  ): Promise<{ success: boolean; message: string }> {
    const userId = requestingUid; // Always use authenticated UID

    // 1. Verify signature
    const expectedSignature = generateRazorpaySignature(
      dto.razorpay_order_id,
      dto.razorpay_payment_id,
      this.keySecret,
    );

    const isValid = safeCompare(expectedSignature, dto.razorpay_signature);

    if (!isValid) {
      this.logger.warn(
        `Invalid signature for order ${dto.razorpay_order_id} | user: ${userId}`,
      );

      // Mark transaction as failed
      await this.markTransactionFailed(dto.razorpay_order_id, dto.razorpay_payment_id);

      throw new BadRequestException('Payment verification failed: invalid signature');
    }

    // 2. Look up existing payment transaction by razorpayOrderId
    const txSnapshot = await this.firebase.firestore
      .collection(PAYMENT_TX_COLLECTION)
      .where('razorpayOrderId', '==', dto.razorpay_order_id)
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (txSnapshot.empty) {
      this.logger.warn(
        `No transaction found for order ${dto.razorpay_order_id} | user: ${userId}`,
      );
      throw new BadRequestException('Transaction not found');
    }

    const txDoc = txSnapshot.docs[0];
    const txData = txDoc.data();

    // 3. Idempotency: already processed?
    if (txData.status === 'Success') {
      this.logger.log(
        `Duplicate verify request ignored. Order: ${dto.razorpay_order_id}`,
      );
      return { success: true, message: 'Payment already processed' };
    }

    const amount = Number(txData.amount);
    if (amount <= 0) {
      throw new BadRequestException('Invalid transaction amount');
    }

    // 4. Atomically credit wallet + update transaction
    const txRef = txDoc.ref;
    const userRef = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const walletTxRef = this.firebase.firestore.collection(WALLET_TX_COLLECTION).doc();

    await this.firebase.firestore.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        throw new NotFoundException('User not found');
      }

      const currentCoins = Number(userDoc.data()?.coins ?? 0);
      const newCoins = currentCoins + amount;

      // Update payment transaction to Success
      transaction.update(txRef, {
        status: 'Success',
        razorpayPaymentId: dto.razorpay_payment_id,
        processedAt: new Date(),
      });

      // Credit user wallet
      transaction.update(userRef, { coins: newCoins });

      // Create wallet transaction entry
      transaction.set(walletTxRef, {
        transactionId: walletTxRef.id,
        userId,
        type: 'deposit',
        amount,
        status: 'completed',
        referenceId: dto.razorpay_order_id,
        razorpayPaymentId: dto.razorpay_payment_id,
        createdAt: new Date(),
      });
    });

    this.logger.log(
      `Payment verified: ${dto.razorpay_payment_id} | user: ${userId} | coins: +${amount}`,
    );

    // Best-effort in-app notification
    try {
      const userDoc = await userRef.get();
      const fcmToken = userDoc.exists
        ? (userDoc.data()?.fcmToken as string | undefined)
        : undefined;

      if (fcmToken) {
        await this.notifications.sendDepositApproved(fcmToken, amount, userId);
      } else {
        await this.notifications.createInAppNotification(
          userId,
          'Deposit Successful',
          `₹${amount} deposited successfully. Your wallet has been credited.`,
          'deposit_approved',
          { amount: String(amount) },
        );
      }
    } catch {
      // Non-fatal
    }

    return { success: true, message: 'Payment verified and wallet credited' };
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────

  private async markTransactionFailed(
    razorpayOrderId: string,
    razorpayPaymentId: string,
  ): Promise<void> {
    try {
      const snapshot = await this.firebase.firestore
        .collection(PAYMENT_TX_COLLECTION)
        .where('razorpayOrderId', '==', razorpayOrderId)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        await snapshot.docs[0].ref.update({
          status: 'Failed',
          razorpayPaymentId,
          processedAt: new Date(),
        });
      }
    } catch (err) {
      this.logger.warn(`Could not mark transaction failed: ${err}`);
    }
  }
}
