import { Injectable } from '@nestjs/common';
import { TournamentsService } from '../tournaments/tournaments.service';
import { DepositsService } from '../deposits/deposits.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { UsersService } from '../users/users.service';
import { CreateTournamentDto } from '../tournaments/dto/create-tournament.dto';
import { UpdateTournamentDto } from '../tournaments/dto/update-tournament.dto';
import { RoomCredentialsDto } from '../tournaments/dto/room-credentials.dto';
import { AdjustCoinsDto } from './dto/adjust-coins.dto';
import { SetWinnersDto } from '../tournaments/dto/set-winners.dto';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly tournamentsService: TournamentsService,
    private readonly depositsService: DepositsService,
    private readonly withdrawalsService: WithdrawalsService,
    private readonly usersService: UsersService,
  ) {}

  async searchUsers(query: string, limit?: number) {
    return this.usersService.searchUsers(query, limit);
  }

  async createTournament(dto: CreateTournamentDto) {
    return this.tournamentsService.create(dto);
  }

  async updateTournament(id: string, dto: UpdateTournamentDto) {
    return this.tournamentsService.update(id, dto);
  }

  async cancelTournament(id: string) {
    return this.tournamentsService.cancel(id);
  }

  async deleteTournament(id: string) {
    return this.tournamentsService.delete(id);
  }

  async setRoomCredentials(tournamentId: string, dto: RoomCredentialsDto) {
    return this.tournamentsService.setRoomCredentials(tournamentId, dto);
  }

  async releaseRoom(tournamentId: string) {
    return this.tournamentsService.releaseRoom(tournamentId);
  }

  async awardWinners(tournamentId: string, dto: SetWinnersDto) {
    return this.tournamentsService.awardWinners(tournamentId, dto.winners);
  }

  async approveDeposit(depositId: string) {
    return this.depositsService.approveDeposit(depositId);
  }

  async listDeposits(status?: string, limit?: number) {
    return this.depositsService.listDepositRequests(status, limit);
  }

  async rejectDeposit(depositId: string) {
    return this.depositsService.rejectDeposit(depositId);
  }

  async approveWithdraw(withdrawId: string, adminRemark?: string) {
    return this.withdrawalsService.approveWithdraw(withdrawId, adminRemark);
  }

  async listWithdrawals(status?: string, limit?: number) {
    return this.withdrawalsService.listWithdrawRequests(status, limit);
  }

  async rejectWithdraw(withdrawId: string, adminRemark?: string) {
    return this.withdrawalsService.rejectWithdraw(withdrawId, adminRemark);
  }

  async adjustUserCoins(dto: AdjustCoinsDto) {
    await this.usersService.adjustCoins(
      dto.userId,
      dto.amount,
      'admin_add',
      dto.reason,
    );
    return this.usersService.findById(dto.userId);
  }

  async banUser(userId: string) {
    await this.usersService.setStatus(userId, 'banned');
    return { message: 'User banned' };
  }

  async unbanUser(userId: string) {
    await this.usersService.setStatus(userId, 'active');
    return { message: 'User unbanned' };
  }

  async getAnalytics() {
    const firestore = this.firebase.firestore;
    const [
      usersSnap,
      tournamentsSnap,
      activeTournamentsSnap,
      pendingDepositsSnap,
      pendingWithdrawalsSnap,
      walletTxSnap,
      depositsApprovedSnap,
      withdrawalsApprovedSnap,
    ] = await Promise.all([
      firestore.collection('users').count().get(),
      firestore.collection('tournaments').count().get(),
      firestore
        .collection('tournaments')
        .where('status', 'in', ['upcoming', 'open', 'live'])
        .count()
        .get(),
      firestore
        .collection('depositRequests')
        .where('status', '==', 'pending')
        .count()
        .get(),
      firestore
        .collection('withdrawRequests')
        .where('status', '==', 'pending')
        .count()
        .get(),
      firestore
        .collection('walletTransactions')
        .where('status', '==', 'completed')
        .where('type', '==', 'tournament_entry')
        .get(),
      firestore
        .collection('walletTransactions')
        .where('status', '==', 'completed')
        .where('type', '==', 'deposit')
        .get(),
      firestore
        .collection('walletTransactions')
        .where('status', '==', 'completed')
        .where('type', '==', 'withdraw')
        .get(),
    ]);

    const totalRevenue = walletTxSnap.docs.reduce(
      (sum, doc) => sum + Number(doc.data().amount ?? 0),
      0,
    );
    const totalDeposits = depositsApprovedSnap.docs.reduce(
      (sum, doc) => sum + Number(doc.data().amount ?? 0),
      0,
    );
    const totalWithdrawals = withdrawalsApprovedSnap.docs.reduce(
      (sum, doc) => sum + Number(doc.data().amount ?? 0),
      0,
    );

    return {
      totalUsers: usersSnap.data().count,
      totalTournaments: tournamentsSnap.data().count,
      activeTournaments: activeTournamentsSnap.data().count,
      pendingDeposits: pendingDepositsSnap.data().count,
      pendingWithdrawals: pendingWithdrawalsSnap.data().count,
      totalDeposits,
      totalWithdrawals,
      totalRevenue,
    };
  }
}
