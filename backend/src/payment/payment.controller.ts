import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { HttpMethodGuard } from '../common/guards/http-method.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../users/domain/enums/role.enum';
import { User } from '../users/domain/entities/user.entity';
import { PaymentService } from './payment.service';
import { Payment } from './domain/payment.entity';
import { CreatePaymentDto, GetPaymentsQueryDto, OutstandingDto } from './domain/payment.dto';

@ApiTags('Payment')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Get('task/:taskId/payments')
  @ApiOperation({ summary: 'Payments recorded against a task' })
  @ApiParam({ name: 'taskId' })
  listForTask(@Param('taskId', ParseIntPipe) taskId: number): Promise<Payment[]> {
    return this.payments.listForTask(taskId);
  }

  @Post('task/:taskId/payments')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Record a payment (in from client / out to worker). Updates the paid flags.' })
  @ApiParam({ name: 'taskId' })
  create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: CreatePaymentDto,
    @CurrentUser() me: User,
  ): Promise<Payment> {
    return this.payments.create(taskId, dto, me?.id);
  }

  @Delete('payment/:id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a payment. Updates the paid flags.' })
  @ApiParam({ name: 'id' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.payments.remove(id);
  }

  @Get('payment')
  @ApiOperation({ summary: 'All payments, newest first, with filters' })
  list(@Query() q: GetPaymentsQueryDto) {
    return this.payments.list(q);
  }

  @Get('payment/outstanding')
  @ApiOperation({ summary: 'Balances: clients who owe you, workers you owe (PKR, net of partial payments)' })
  @ApiResponse({ status: 200, type: OutstandingDto })
  outstanding(): Promise<OutstandingDto> {
    return this.payments.outstanding();
  }
}
