import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';
import { RoomCredentialsDto } from './dto/room-credentials.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { WinnerInputDto } from './dto/set-winners.dto';

const TOURNAMENTS_COLLECTION = 'tournaments';
const PARTICIPANTS_COLLECTION = 'participants';
const USERS_COLLECTION = 'users';
const WALLET_TX_COLLECTION = 'walletTransactions';

export interface TournamentRecord {
  tournamentId: string;
  title: string;
  gameName: string;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  currentPlayers: number;
  startTime: string;
  status: string;
  bannerImage?: string;
  roomId?: string;
  roomPassword?: string;
  roomReleased?: boolean;
}

interface ResolvedWinner {
  userId: string;
  username: string;
  prizeAmount: number;
  rank?: number;
}

@Injectable()
export class TournamentsService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly notifications: NotificationsService,
  ) {}

  private async getParticipantUserIds(tournamentId: string): Promise<string[]> {
    const snapshot = await this.firebase.firestore
      .collection(PARTICIPANTS_COLLECTION)
      .where('tournamentId', '==', tournamentId)
      .get();
    return snapshot.docs.map((doc) => String(doc.data().userId));
  }

  private async resolveWinner(
    winner: WinnerInputDto,
    usersRef: FirebaseFirestore.CollectionReference,
  ): Promise<ResolvedWinner> {
    const rawUserId = String(winner.userId ?? '').trim();
    const rawUsername = String(winner.username ?? '').trim();
    const identifier = rawUsername || rawUserId;

    if (!identifier) {
      throw new BadRequestException(
        'Each winner must include userId or username',
      );
    }

    const prizeAmount = Number(winner.prizeAmount ?? 0);
    if (!Number.isFinite(prizeAmount) || prizeAmount <= 0) {
      throw new BadRequestException(
        `Invalid prize amount for winner: ${identifier}`,
      );
    }

    if (rawUserId) {
      const userDoc = await usersRef.doc(rawUserId).get();
      if (userDoc.exists) {
        const userData = userDoc.data()!;
        return {
          userId: userDoc.id,
          username: String(userData.username ?? rawUserId),
          prizeAmount,
          rank: winner.rank,
        };
      }
    }

    const usernameForLookup = rawUsername || rawUserId;
    const usernameSnapshot = await usersRef
      .where('usernameLower', '==', usernameForLookup.toLowerCase())
      .limit(2)
      .get();

    if (usernameSnapshot.empty) {
      throw new NotFoundException(`Winner user not found: ${identifier}`);
    }

    if (usernameSnapshot.size > 1) {
      throw new ConflictException(
        `Multiple users found for username "${usernameForLookup}". Use userId instead.`,
      );
    }

    const matchedDoc = usernameSnapshot.docs[0];
    const matchedData = matchedDoc.data();
    return {
      userId: matchedDoc.id,
      username: String(matchedData.username ?? usernameForLookup),
      prizeAmount,
      rank: winner.rank,
    };
  }

  private docToTournament(doc: FirebaseFirestore.DocumentSnapshot): TournamentRecord {
    const d = doc.data()!;
    return {
      tournamentId: doc.id,
      title: d.title ?? '',
      gameName: d.gameName ?? '',
      entryFee: Number(d.entryFee ?? 0),
      prizePool: Number(d.prizePool ?? 0),
      maxPlayers: Number(d.maxPlayers ?? 0),
      currentPlayers: Number(d.currentPlayers ?? 0),
      startTime: d.startTime ?? '',
      status: d.status ?? 'upcoming',
      bannerImage: d.bannerImage ?? undefined,
      roomId: d.roomId,
      roomPassword: d.roomPassword,
      roomReleased: Boolean(d.roomReleased ?? false),
    };
  }

  async create(dto: CreateTournamentDto): Promise<TournamentRecord> {
    const ref = this.firebase.firestore.collection(TOURNAMENTS_COLLECTION).doc();
    const title = dto.title;
    const gameName = dto.gameName;
    const data = {
      tournamentId: ref.id,
      title,
      titleLower: title.toLowerCase(),
      gameName,
      gameNameLower: gameName.toLowerCase(),
      entryFee: dto.entryFee,
      prizePool: dto.prizePool,
      maxPlayers: dto.maxPlayers,
      currentPlayers: 0,
      startTime: dto.startTime,
      status: 'upcoming',
      bannerImage: dto.bannerImage ?? null,
      roomId: null,
      roomPassword: null,
      roomReleased: Boolean(dto.roomReleased ?? false),
    };
    await ref.set(data);

    // Best-effort global announcement for all users.
    try {
      await this.notifications.createGlobalNotification(
        'New Tournament Live',
        `${title} is now open. Join now and compete for ${dto.prizePool} coins.`,
        'new_tournament',
        { tournamentId: ref.id },
      );
      await this.notifications.sendToTopic(
        'all_users',
        'New Tournament Live',
        `${title} is now open. Join now and compete for ${dto.prizePool} coins.`,
        { type: 'new_tournament', tournamentId: ref.id },
      );
    } catch {
      // ignore global announcement failures
    }

    return this.docToTournament(await ref.get());
  }

  async findAll(status?: string): Promise<TournamentRecord[]> {
    let query = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .orderBy('startTime', 'desc');
    if (status) {
      query = query.where('status', '==', status) as FirebaseFirestore.Query;
    }
    const snapshot = await query.limit(100).get();
    return snapshot.docs.map((doc) => this.docToTournament(doc));
  }

  async findOne(tournamentId: string): Promise<TournamentRecord> {
    const doc = await this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId)
      .get();
    if (!doc.exists) {
      throw new NotFoundException('Tournament not found');
    }
    return this.docToTournament(doc);
  }

  async update(
    tournamentId: string,
    dto: UpdateTournamentDto,
  ): Promise<TournamentRecord> {
    const ref = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Tournament not found');
    }
    const currentData = doc.data()!;
    const currentPlayers = Number(currentData.currentPlayers ?? 0);

    const updates: Record<string, unknown> = {};
    if (dto.title !== undefined) updates.title = dto.title;
    if (dto.gameName !== undefined) updates.gameName = dto.gameName;
    if (dto.title !== undefined) updates.titleLower = dto.title.toLowerCase();
    if (dto.gameName !== undefined)
      updates.gameNameLower = dto.gameName.toLowerCase();
    if (dto.entryFee !== undefined) updates.entryFee = dto.entryFee;
    if (dto.prizePool !== undefined) updates.prizePool = dto.prizePool;
    if (dto.maxPlayers !== undefined) {
      if (dto.maxPlayers < currentPlayers) {
        throw new BadRequestException(
          `maxPlayers cannot be less than current participants (${currentPlayers})`,
        );
      }
      updates.maxPlayers = dto.maxPlayers;
    }
    if (dto.startTime !== undefined) updates.startTime = dto.startTime;
    if (dto.status !== undefined) updates.status = dto.status;
    if (dto.bannerImage !== undefined) updates.bannerImage = dto.bannerImage;
    if (dto.roomReleased !== undefined)
      updates.roomReleased = Boolean(dto.roomReleased);
    if (Object.keys(updates).length === 0) {
      return this.findOne(tournamentId);
    }
    await ref.update(updates);
    return this.findOne(tournamentId);
  }

  async cancel(tournamentId: string): Promise<TournamentRecord> {
    const ref = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Tournament not found');
    }
    await ref.update({ status: 'cancelled' });
    return this.findOne(tournamentId);
  }

  async delete(tournamentId: string): Promise<void> {
    const ref = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    await this.firebase.firestore.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundException('Tournament not found');
      }
      const currentPlayers = Number(doc.data()?.currentPlayers ?? 0);
      if (currentPlayers > 0) {
        throw new BadRequestException(
          'Cannot delete tournament with participants',
        );
      }
      tx.delete(ref);
    });
  }

  async setRoomCredentials(
    tournamentId: string,
    dto: RoomCredentialsDto,
  ): Promise<TournamentRecord> {
    const ref = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Tournament not found');
    }
    const data = doc.data()!;
    const currentPlayers = Number(data.currentPlayers ?? 0);
    const maxPlayers = Number(data.maxPlayers ?? 0);
    const canAutoRelease = currentPlayers >= maxPlayers;

    await ref.update({
      roomId: dto.roomId,
      roomPassword: dto.roomPassword,
      roomReleased: canAutoRelease,
    });
    if (canAutoRelease) {
      const userIds = await this.getParticipantUserIds(tournamentId);
      await this.notifications.sendRoomDetailsAvailable(tournamentId, userIds);
    }
    return this.findOne(tournamentId);
  }

  async releaseRoom(tournamentId: string): Promise<TournamentRecord> {
    const ref = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new NotFoundException('Tournament not found');
    }
    const data = doc.data()!;
    if (!data.roomId || !data.roomPassword) {
      throw new BadRequestException(
        'Set room credentials before releasing room details',
      );
    }

    await ref.update({ roomReleased: true });
    const userIds = await this.getParticipantUserIds(tournamentId);
    await this.notifications.sendRoomDetailsAvailable(tournamentId, userIds);
    return this.findOne(tournamentId);
  }

  async joinTournament(
    userId: string,
    tournamentId: string,
    gameAccountName: string,
  ): Promise<{ joined: boolean }> {
    const sanitizedGameAccountName = String(gameAccountName ?? '').trim();
    if (!sanitizedGameAccountName) {
      throw new BadRequestException('Game account name is required');
    }

    const tournamentRef = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const userRef = this.firebase.firestore.collection(USERS_COLLECTION).doc(userId);
    const participantsRef = this.firebase.firestore.collection(PARTICIPANTS_COLLECTION);
    const walletTxRef = this.firebase.firestore.collection(WALLET_TX_COLLECTION).doc();

    const participantQuery = await participantsRef
      .where('tournamentId', '==', tournamentId)
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (!participantQuery.empty) {
      throw new ConflictException('Already joined this tournament');
    }

    const result = await this.firebase.firestore.runTransaction(async (transaction) => {
      const tournamentDoc = await transaction.get(tournamentRef);
      const userDoc = await transaction.get(userRef);

      if (!tournamentDoc.exists || !userDoc.exists) {
        throw new NotFoundException('Tournament or user not found');
      }

      const t = tournamentDoc.data()!;
      const u = userDoc.data()!;
      const entryFee = Number(t.entryFee ?? 0);
      const currentPlayers = Number(t.currentPlayers ?? 0);
      const maxPlayers = Number(t.maxPlayers ?? 0);
      const userCoins = Number(u.coins ?? 0);
      const status = t.status ?? 'upcoming';

      const existingParticipant = await transaction.get(
        participantsRef
          .where('tournamentId', '==', tournamentId)
          .where('userId', '==', userId)
          .limit(1),
      );
      if (!existingParticipant.empty) {
        throw new ConflictException('Already joined this tournament');
      }

      if (status !== 'upcoming' && status !== 'open') {
        throw new BadRequestException('Tournament is not open for registration');
      }
      if (currentPlayers >= maxPlayers) {
        throw new BadRequestException('Tournament is full');
      }
      if (userCoins < entryFee) {
        throw new BadRequestException('Insufficient balance');
      }
      if (entryFee < 0) {
        throw new BadRequestException('Invalid tournament configuration');
      }

      const participantRef = participantsRef.doc();
      transaction.update(userRef, { coins: userCoins - entryFee });
      const updatedPlayers = currentPlayers + 1;
      const shouldReleaseRoom =
        updatedPlayers >= maxPlayers &&
        Boolean(t.roomId) &&
        Boolean(t.roomPassword);

      transaction.update(tournamentRef, {
        currentPlayers: updatedPlayers,
        ...(shouldReleaseRoom ? { roomReleased: true } : {}),
      });
      transaction.set(participantRef, {
        participantId: participantRef.id,
        tournamentId,
        userId,
        gameAccountName: sanitizedGameAccountName,
        joinedAt: new Date(),
      });
      transaction.set(walletTxRef, {
        transactionId: walletTxRef.id,
        userId,
        type: 'tournament_entry',
        amount: entryFee,
        status: 'completed',
        referenceId: tournamentId,
        createdAt: new Date(),
      });

      return { joined: true };
    });

    // Best-effort notifications (outside the transaction)
    try {
      const tournamentDoc = await tournamentRef.get();
      const tournamentTitle = String(tournamentDoc.data()?.title ?? 'tournament');
      await this.notifications.createInAppNotification(
        userId,
        'Tournament Joined',
        `You joined ${tournamentTitle} successfully.`,
        'tournament_joined',
        { tournamentId },
      );

      const userDoc = await userRef.get();
      const token = userDoc.exists ? (userDoc.data()?.fcmToken as string | undefined) : undefined;
      if (token) {
        await this.notifications.subscribeTokenToTopic(token, `tournament_${tournamentId}`);
        const tData = tournamentDoc.data();
        await this.notifications.sendTournamentJoined(
          token,
          tournamentTitle,
          tournamentId,
          userId,
        );
        const playersNow = Number(tData?.currentPlayers ?? 0);
        const maxPlayers = Number(tData?.maxPlayers ?? 0);
        const roomReleased = Boolean(tData?.roomReleased ?? false);
        if (!roomReleased && playersNow >= maxPlayers) {
          const userIds = await this.getParticipantUserIds(tournamentId);
          await this.notifications.sendRoomDetailsAvailable(tournamentId, userIds);
        }
      }
    } catch {
      // ignore notification failures
    }

    return result;
  }

  async getMyTournaments(userId: string): Promise<Array<TournamentRecord & { joinedAt: unknown }>> {
    const participantSnapshot = await this.firebase.firestore
      .collection(PARTICIPANTS_COLLECTION)
      .where('userId', '==', userId)
      .get();

    const tournamentIds = participantSnapshot.docs.map((d) => d.data().tournamentId);
    if (tournamentIds.length === 0) return [];

    const results: Array<TournamentRecord & { joinedAt: unknown; joinedAtMs: number }> = [];
    for (let i = 0; i < participantSnapshot.docs.length; i++) {
      const partDoc = participantSnapshot.docs[i];
      const partData = partDoc.data();
      const joinedAtRaw = partData.joinedAt;
      const joinedAtMs =
        joinedAtRaw && typeof joinedAtRaw.toDate === 'function'
          ? joinedAtRaw.toDate().getTime()
          : Number.isFinite(new Date(String(joinedAtRaw ?? 0)).getTime())
            ? new Date(String(joinedAtRaw ?? 0)).getTime()
            : 0;
      const tourDoc = await this.firebase.firestore
        .collection(TOURNAMENTS_COLLECTION)
        .doc(partData.tournamentId)
        .get();
      if (tourDoc.exists) {
        results.push({
          ...this.docToTournament(tourDoc),
          joinedAt: joinedAtRaw,
          joinedAtMs,
        });
      }
    }
    results.sort((a, b) => b.joinedAtMs - a.joinedAtMs);
    return results.map(({ joinedAtMs, ...item }) => item);
  }

  async getMatchRoom(userId: string, tournamentId: string): Promise<{
    roomId: string;
    roomPassword: string;
    tournament: TournamentRecord;
  }> {
    const participantSnapshot = await this.firebase.firestore
      .collection(PARTICIPANTS_COLLECTION)
      .where('tournamentId', '==', tournamentId)
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (participantSnapshot.empty) {
      throw new BadRequestException('You have not joined this tournament');
    }

    const tournament = await this.findOne(tournamentId);
    const isFull =
      Number(tournament.currentPlayers ?? 0) >=
      Number(tournament.maxPlayers ?? 0);
    const roomReleased = Boolean(tournament.roomReleased ?? false) || isFull;
    if (!tournament.roomId || !tournament.roomPassword || !roomReleased) {
      throw new BadRequestException('Room details not yet available');
    }

    return {
      roomId: tournament.roomId,
      roomPassword: tournament.roomPassword,
      tournament,
    };
  }

  async awardWinners(
    tournamentId: string,
    winners: WinnerInputDto[],
  ): Promise<{ tournamentId: string; paidWinners: number }> {
    if (!Array.isArray(winners) || winners.length === 0) {
      throw new BadRequestException('At least one winner is required');
    }

    const tournamentRef = this.firebase.firestore
      .collection(TOURNAMENTS_COLLECTION)
      .doc(tournamentId);
    const usersRef = this.firebase.firestore.collection(USERS_COLLECTION);
    const now = new Date();
    const resolvedWinners = await Promise.all(
      winners.map((winner) => this.resolveWinner(winner, usersRef)),
    );

    const uniqueUserIds = new Set<string>();
    for (const winner of resolvedWinners) {
      if (uniqueUserIds.has(winner.userId)) {
        throw new BadRequestException(
          `Duplicate winner userId: ${winner.userId}`,
        );
      }
      uniqueUserIds.add(winner.userId);
    }

    await this.firebase.firestore.runTransaction(async (transaction) => {
      const tournamentDoc = await transaction.get(tournamentRef);
      if (!tournamentDoc.exists) {
        throw new NotFoundException('Tournament not found');
      }
      const tournamentData = tournamentDoc.data()!;
      if (tournamentData.status === 'cancelled') {
        throw new BadRequestException(
          'Cannot distribute prizes for cancelled tournament',
        );
      }

      for (const winner of resolvedWinners) {
        const userRef = usersRef.doc(winner.userId);
        const userDoc = await transaction.get(userRef);
        if (!userDoc.exists) {
          throw new NotFoundException(`Winner user not found: ${winner.userId}`);
        }

        const currentCoins = Number(userDoc.data()?.coins ?? 0);
        const prizeAmount = Number(winner.prizeAmount ?? 0);
        transaction.update(userRef, { coins: currentCoins + prizeAmount });

        const walletTxRef = this.firebase.firestore
          .collection(WALLET_TX_COLLECTION)
          .doc();
        transaction.set(walletTxRef, {
          transactionId: walletTxRef.id,
          userId: winner.userId,
          type: 'tournament_win',
          amount: prizeAmount,
          status: 'completed',
          referenceId: tournamentId,
          createdAt: now,
          meta: {
            rank: winner.rank ?? null,
          },
        });
      }

      transaction.update(tournamentRef, {
        status: 'completed',
        completedAt: now,
        winners: resolvedWinners.map((winner) => ({
          userId: winner.userId,
          username: winner.username,
          prizeAmount: winner.prizeAmount,
          rank: winner.rank ?? null,
        })),
      });
    });

    try {
      const tournamentDoc = await tournamentRef.get();
      const tournamentTitle = String(tournamentDoc.data()?.title ?? 'tournament');
      for (const winner of resolvedWinners) {
        const userDoc = await usersRef.doc(winner.userId).get();
        const token = userDoc.exists
          ? (userDoc.data()?.fcmToken as string | undefined)
          : undefined;
        if (token) {
          await this.notifications.sendPrizeWon(
            token,
            tournamentTitle,
            winner.prizeAmount,
            tournamentId,
            winner.userId,
          );
        }
      }
    } catch {
      // ignore notification failures
    }

    return { tournamentId, paidWinners: resolvedWinners.length };
  }
}
