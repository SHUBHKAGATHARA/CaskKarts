import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FirebaseService } from '../firebase/firebase.service';
import { SearchService } from './search.service';

const ADMINS_COLLECTION = 'admins';

@Controller('search')
@UseGuards(AuthGuard)
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly firebase: FirebaseService,
  ) {}

  private async isAdmin(uid: string, email?: string): Promise<boolean> {
    if (String(email ?? '').toLowerCase() === 'kagatharashubham9@gmail.com') {
      return true;
    }
    if (email) {
      const byEmail = await this.firebase.firestore
        .collection(ADMINS_COLLECTION)
        .where('email', '==', email)
        .limit(1)
        .get();
      if (!byEmail.empty) return true;
    }
    const byUid = await this.firebase.firestore
      .collection(ADMINS_COLLECTION)
      .where('uid', '==', uid)
      .limit(1)
      .get();
    return !byUid.empty;
  }

  @Get()
  async search(
    @CurrentUser('uid') uid: string,
    @CurrentUser('email') email: string | undefined,
    @Query('q') q?: string,
    @Query('limit') limit?: string,
  ) {
    const query = (q ?? '').trim();
    const safeLimit = limit ? parseInt(limit, 10) : 8;
    const isAdmin = await this.isAdmin(uid, email);

    const tournaments = await this.searchService.searchTournaments(query, safeLimit);
    const matches = await this.searchService.searchMatches(uid, query, safeLimit);
    const users = isAdmin
      ? await this.searchService.searchUsers(query, safeLimit)
      : [];
    const transactions = isAdmin
      ? await this.searchService.searchWalletTransactions(query, safeLimit)
      : [];

    return {
      success: true,
      message: 'Search results',
      data: {
        isAdmin,
        tournaments,
        matches,
        users,
        transactions,
      },
    };
  }
}

