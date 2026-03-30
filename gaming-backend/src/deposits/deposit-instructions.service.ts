import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DepositInstructionsService {
  constructor(private readonly config: ConfigService) {}

  getInstructions(): {
    upiId: string;
    beneficiaryName: string;
    qrCodeUrl: string | null;
  } {
    const upiId =
      this.config.get<string>('DEPOSIT_UPI_ID') ?? '8799380134@naviaxis';
    const beneficiaryName =
      this.config.get<string>('DEPOSIT_BENEFICIARY_NAME') ??
      'Kagathara Shubham';
    const qrCodeUrl =
      this.config.get<string>('DEPOSIT_QR_URL') ?? null;
    return { upiId, beneficiaryName, qrCodeUrl };
  }
}
