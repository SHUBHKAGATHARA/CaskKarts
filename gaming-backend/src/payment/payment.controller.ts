import {
  Body,
  Controller,
  Post,
  UseGuards,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('payment')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  /**
   * POST /api/payment/create-order
   * Creates a Razorpay order and persists a Pending payment transaction.
   */
  @Post('create-order')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Body() dto: CreateOrderDto,
    @CurrentUser('uid') uid: string,
  ) {
    this.logger.log(`Create order requested by user: ${uid}`);
    const result = await this.paymentService.createOrder(dto, uid);
    return {
      success: true,
      message: 'Order created',
      data: result,
    };
  }

  /**
   * POST /api/payment/verify
   * Verifies Razorpay signature, then atomically credits the user wallet.
   */
  @Post('verify')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async verifyPayment(
    @Body() dto: VerifyPaymentDto,
    @CurrentUser('uid') uid: string,
  ) {
    this.logger.log(`Verify payment requested by user: ${uid}`);
    const result = await this.paymentService.verifyPayment(dto, uid);
    return {
      success: result.success,
      message: result.message,
      data: null,
    };
  }
}
