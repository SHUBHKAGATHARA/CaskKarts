export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
}

export type UserRole = "ADMIN" | "USER";

export interface UserProfile {
  id: string;
  userId?: string;
  username: string;
  email: string;
  role: UserRole;
  walletBalance: number;
  coins?: number;
  createdAt: string;
  phone?: string;
  upiId?: string;
  status?: string;
}

export interface User {
  userId: string;
  username: string;
  email: string;
  role?: UserRole;
  walletBalance?: number;
  phone?: string;
  coins: number;
  upiId?: string;
  createdAt: string;
  status: string;
}

export interface Tournament {
  tournamentId: string;
  title: string;
  gameName: string;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  currentPlayers: number;
  startTime: string;
  status: string;
  joinedAt?: string;
  bannerImage?: string;
  roomReleased?: boolean;
}

export interface WalletData {
  balance: number;
  userId: string;
  totalDeposited?: number;
  totalWithdrawn?: number;
}

export interface WalletTransaction {
  transactionId: string;
  userId: string;
  type:
    | "deposit"
    | "withdraw"
    | "tournament_entry"
    | "tournament_win"
    | "admin_add";
  amount: number;
  status: "pending" | "completed" | "failed";
  referenceId?: string;
  createdAt: string;
}

export interface DepositRequest {
  id: string;
  userId: string;
  amount: number;
  screenshotUrl: string;
  status: string;
  createdAt: string;
}

export interface WithdrawRequest {
  id: string;
  userId: string;
  amount: number;
  coins?: number;
  upiId: string;
  status: "pending" | "approved" | "rejected";
  adminRemark?: string;
  createdAt: string;
}

export interface NotificationRecord {
  notificationId?: string;
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface DepositRequestRecord {
  id: string;
  userId: string;
  amount: number;
  paymentMethod: "UPI" | "QR Code" | "Crypto";
  proofUrl: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface PlatformAnalytics {
  totalDeposits: number;
  totalWithdrawals: number;
  totalUsers: number;
  totalTournaments: number;
  activeTournaments: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalRevenue: number;
}

export interface DepositInstructions {
  upiId: string;
  beneficiaryName: string;
  qrCodeUrl: string | null;
}

export interface MatchRoom {
  roomId: string;
  roomPassword: string;
  tournament: Tournament;
}
