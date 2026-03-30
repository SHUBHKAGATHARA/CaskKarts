import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class SearchService {
  constructor(private readonly firebase: FirebaseService) {}

  async searchTournaments(query: string, limit = 8) {
    const q = (query ?? '').trim().toLowerCase();
    const safeLimit = Math.min(25, Math.max(1, limit));
    if (!q) return [];

    const byTitle = await this.firebase.firestore
      .collection('tournaments')
      .orderBy('titleLower')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(safeLimit)
      .get();

    const byGame = await this.firebase.firestore
      .collection('tournaments')
      .orderBy('gameNameLower')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(safeLimit)
      .get();

    const map = new Map<string, Record<string, unknown>>();
    [...byTitle.docs, ...byGame.docs].forEach((d) => {
      const data = d.data();
      map.set(d.id, {
        tournamentId: d.id,
        title: data.title ?? '',
        gameName: data.gameName ?? '',
        entryFee: Number(data.entryFee ?? 0),
        prizePool: Number(data.prizePool ?? 0),
        currentPlayers: Number(data.currentPlayers ?? 0),
        maxPlayers: Number(data.maxPlayers ?? 0),
        startTime: data.startTime ?? '',
        status: data.status ?? 'upcoming',
      });
    });
    return Array.from(map.values()).slice(0, safeLimit);
  }

  async searchUsers(query: string, limit = 8) {
    const q = (query ?? '').trim().toLowerCase();
    const safeLimit = Math.min(25, Math.max(1, limit));
    if (!q) return [];

    const byUsername = await this.firebase.firestore
      .collection('users')
      .orderBy('usernameLower')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(safeLimit)
      .get();

    const byEmail = await this.firebase.firestore
      .collection('users')
      .orderBy('emailLower')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(safeLimit)
      .get();

    const map = new Map<string, Record<string, unknown>>();
    [...byUsername.docs, ...byEmail.docs].forEach((d) => {
      const data = d.data();
      map.set(d.id, {
        userId: d.id,
        username: data.username ?? '',
        email: data.email ?? '',
        coins: Number(data.coins ?? 0),
        status: data.status ?? 'active',
      });
    });
    return Array.from(map.values()).slice(0, safeLimit);
  }

  async searchWalletTransactions(query: string, limit = 8) {
    const q = (query ?? '').trim();
    const safeLimit = Math.min(25, Math.max(1, limit));
    if (!q) return [];

    // Best effort: treat query as userId for exact match.
    const snapshot = await this.firebase.firestore
      .collection('walletTransactions')
      .where('userId', '==', q)
      .orderBy('createdAt', 'desc')
      .limit(safeLimit)
      .get();
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        transactionId: d.id,
        userId: data.userId,
        type: data.type,
        amount: data.amount,
        status: data.status,
        referenceId: data.referenceId,
        createdAt: data.createdAt,
      };
    });
  }

  async searchMatches(userId: string, query: string, limit = 8) {
    const q = (query ?? '').trim().toLowerCase();
    const safeLimit = Math.min(25, Math.max(1, limit));
    if (!q) return [];

    const participantSnapshot = await this.firebase.firestore
      .collection('participants')
      .where('userId', '==', userId)
      .orderBy('joinedAt', 'desc')
      .limit(100)
      .get();

    if (participantSnapshot.empty) {
      return [];
    }

    const results: Array<Record<string, unknown>> = [];
    for (const participant of participantSnapshot.docs) {
      const data = participant.data();
      const tournamentId = String(data.tournamentId ?? '');
      if (!tournamentId) continue;

      const tournamentDoc = await this.firebase.firestore
        .collection('tournaments')
        .doc(tournamentId)
        .get();
      if (!tournamentDoc.exists) continue;

      const tournamentData = tournamentDoc.data()!;
      const title = String(tournamentData.title ?? '');
      const gameName = String(tournamentData.gameName ?? '');
      const haystack = `${title} ${gameName}`.toLowerCase();
      if (!haystack.includes(q)) continue;

      results.push({
        matchId: participant.id,
        tournamentId,
        title,
        gameName,
        status: tournamentData.status ?? 'upcoming',
        startTime: tournamentData.startTime ?? '',
        joinedAt: data.joinedAt ?? null,
      });
      if (results.length >= safeLimit) break;
    }

    return results;
  }
}

