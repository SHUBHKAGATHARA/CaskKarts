import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const USERS_COLLECTION = 'users';

export interface UserRecord {
  userId: string;
  username: string;
  email: string;
  phone?: string;
  coins: number;
  upiId?: string;
  createdAt: FirebaseFirestore.Timestamp | { _seconds: number };
  status: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly firebase: FirebaseService) {}

  private docToUser(doc: FirebaseFirestore.DocumentSnapshot): UserRecord | null {
    const d = doc.data();
    if (!d) return null;
    return {
      userId: doc.id,
      username: d.username ?? '',
      email: d.email ?? '',
      phone: d.phone,
      coins: Number(d.coins ?? 0),
      upiId: d.upiId,
      createdAt: d.createdAt,
      status: d.status ?? 'active',
    };
  }

  async findByUid(uid: string): Promise<UserRecord | null> {
    const doc = await this.firebase.firestore
      .collection(USERS_COLLECTION)
      .doc(uid)
      .get();
    if (!doc.exists) return null;
    return this.docToUser(doc);
  }

  async findById(userId: string): Promise<UserRecord> {
    const doc = await this.firebase.firestore
      .collection(USERS_COLLECTION)
      .doc(userId)
      .get();
    if (!doc.exists) {
      throw new NotFoundException('User not found');
    }
    return this.docToUser(doc) as UserRecord;
  }

  async getOrCreate(uid: string, createUserDto: CreateUserDto): Promise<UserRecord> {
    const ref = this.firebase.firestore.collection(USERS_COLLECTION).doc(uid);
    const existing = await ref.get();
    if (existing.exists) {
      return this.docToUser(existing) as UserRecord;
    }

    const now = new Date();
    const username =
      createUserDto.username ??
      createUserDto.email?.split('@')[0] ??
      'user';
    const email = createUserDto.email ?? '';
    const data = {
      userId: uid,
      username,
      usernameLower: username.toLowerCase(),
      email,
      emailLower: email.toLowerCase(),
      phone: createUserDto.phone ?? null,
      coins: 0,
      upiId: createUserDto.upiId ?? null,
      createdAt: now,
      status: 'active',
    };
    await ref.set(data);
    return {
      userId: uid,
      username: data.username,
      email: data.email,
      phone: data.phone ?? undefined,
      coins: 0,
      upiId: data.upiId ?? undefined,
      createdAt: data.createdAt as unknown as FirebaseFirestore.Timestamp,
      status: 'active',
    };
  }

  async update(userId: string, updateUserDto: UpdateUserDto): Promise<UserRecord> {
    const ref = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('User not found');
    }
    const updates: Record<string, unknown> = {};
    if (updateUserDto.username !== undefined) {
      updates.username = updateUserDto.username;
      updates.usernameLower = updateUserDto.username.toLowerCase();
    }
    if (updateUserDto.phone !== undefined) updates.phone = updateUserDto.phone;
    if (updateUserDto.upiId !== undefined) updates.upiId = updateUserDto.upiId;
    if (Object.keys(updates).length > 0) {
      await ref.update(updates);
    }
    return this.findById(userId);
  }

  async searchUsers(
    query: string,
    limit = 20,
  ): Promise<Array<Pick<UserRecord, 'userId' | 'username' | 'email' | 'coins' | 'status'>>> {
    const safeLimit = Math.min(50, Math.max(1, limit));
    const q = (query ?? '').trim().toLowerCase();

    let snapshot: FirebaseFirestore.QuerySnapshot;
    if (!q) {
      snapshot = await this.firebase.firestore
        .collection(USERS_COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(safeLimit)
        .get();
    } else {
      snapshot = await this.firebase.firestore
        .collection(USERS_COLLECTION)
        .orderBy('usernameLower')
        .startAt(q)
        .endAt(q + '\uf8ff')
        .limit(safeLimit)
        .get();
    }

    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        userId: d.id,
        username: data.username ?? '',
        email: data.email ?? '',
        coins: Number(data.coins ?? 0),
        status: data.status ?? 'active',
      };
    });
  }

  async getBalance(userId: string): Promise<number> {
    const user = await this.findById(userId);
    return user.coins;
  }

  async setStatus(userId: string, status: 'active' | 'banned'): Promise<void> {
    const ref = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('User not found');
    }
    await ref.update({ status });
  }

  async adjustCoins(
    userId: string,
    amount: number,
    type: string,
    referenceId?: string,
  ): Promise<void> {
    if (amount === 0) return;
    const ref = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const txRef = this.firebase.firestore.collection('walletTransactions').doc();

    await this.firebase.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      if (!doc.exists) {
        throw new NotFoundException('User not found');
      }
      const currentCoins = Number(doc.data()?.coins ?? 0);
      const newCoins = currentCoins + amount;
      if (newCoins < 0) {
        throw new BadRequestException('Insufficient balance');
      }
      transaction.update(ref, { coins: newCoins });
      transaction.set(txRef, {
        transactionId: txRef.id,
        userId,
        type,
        amount: Math.abs(amount),
        status: 'completed',
        referenceId: referenceId ?? null,
        createdAt: new Date(),
      });
    });
  }
}
