import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DepositsService } from './deposits.service';
import { DepositUploadService } from './deposit-upload.service';
import { DepositInstructionsService } from './deposit-instructions.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { ensureActiveUser } from '../common/helpers/user.helper';

const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024; // 5MB

@Controller('deposit-request')
export class DepositsController {
  constructor(
    private readonly depositsService: DepositsService,
    private readonly depositUploadService: DepositUploadService,
    private readonly depositInstructionsService: DepositInstructionsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('screenshot'))
  async createDepositRequest(
    @CurrentUser('uid') uid: string,
    @Body('amount') amountRaw: string,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_SCREENSHOT_SIZE,
            errorMessage: 'Screenshot must be at most 5MB',
          }),
          new FileTypeValidator({
            fileType: /(image\/jpeg|image\/png|image\/webp)/,
            errorMessage: 'Screenshot must be JPEG, PNG or WebP',
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);

    const amount = amountRaw != null ? Number(amountRaw) : NaN;
    if (Number.isNaN(amount) || amount < 1 || amount > 10_000_000) {
      throw new BadRequestException(
        'Amount must be a number between 1 and 10,000,000',
      );
    }

    const screenshotUrl = await this.depositUploadService.uploadScreenshot(
      user.userId,
      file,
    );
    const result = await this.depositsService.createDepositRequest(
      user.userId,
      amount,
      screenshotUrl,
    );
    return { success: true, message: 'Deposit request submitted', data: result };
  }

  @Get()
  @UseGuards(AuthGuard)
  async getMyDeposits(@CurrentUser('uid') uid: string) {
    const user = await this.usersService.findByUid(uid);
    if (!user) {
      return { success: false, message: 'User not found', data: null };
    }
    ensureActiveUser(user);
    const deposits = await this.depositsService.getMyDeposits(user.userId);
    return { success: true, message: 'Deposit requests', data: deposits };
  }
}

@Controller('deposit-instructions')
export class DepositInstructionsController {
  constructor(
    private readonly depositInstructionsService: DepositInstructionsService,
  ) {}

  @Get()
  async getInstructions() {
    const data = this.depositInstructionsService.getInstructions();
    return { success: true, message: 'Deposit instructions', data };
  }
}
