import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WorkerService } from '../services/worker.service';
import { CreateWorkerDto } from '../domain/dtos/create-worker.dto';
import { UpdateWorkerDto } from '../domain/dtos/update-worker.dto';
import { GetWorkerQueryDto } from '../domain/dtos/get-workers-query.dto';
import { Worker } from '../domain/entities/worker.entity';
import { TaskStatsService } from '../../task/services/task-stats.service';
import { TaskSummaryDto } from '../../task/domain/dtos/task-summary.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { HttpMethodGuard } from '../../common/guards/http-method.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../users/domain/enums/role.enum';

@ApiTags('Worker')
@ApiBearerAuth()
@Controller('worker')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class WorkerController {
  constructor(
    private readonly workerService: WorkerService,
    private readonly taskStats: TaskStatsService,
  ) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a worker' })
  @ApiResponse({ status: 409, description: 'Worker name already exists' })
  async create(@Body() dto: CreateWorkerDto): Promise<Worker> {
    return this.workerService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List workers with filters and pagination' })
  async findAll(@Query() filters: GetWorkerQueryDto) {
    return this.workerService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a worker' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 404, description: 'Worker not found' })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<Worker> {
    return this.workerService.findById(id);
  }

  @Get(':id/summary')
  @ApiOperation({ summary: 'Totals for this worker: tasks, budget, paid, unpaid, on-time rate' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: TaskSummaryDto })
  async summary(@Param('id', ParseIntPipe) id: number): Promise<TaskSummaryDto> {
    await this.workerService.findById(id);
    return this.taskStats.summary({ workerId: id });
  }

  @Get(':id/bank-details')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get decrypted bank details (admin only)' })
  @ApiParam({ name: 'id' })
  async getBankDetails(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ bankDetails?: string }> {
    return this.workerService.getBankDetails(id);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.EDITOR)
  @ApiOperation({ summary: 'Update a worker' })
  @ApiParam({ name: 'id' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWorkerDto,
  ): Promise<Worker> {
    return this.workerService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a worker (blocked if the worker has tasks)' })
  @ApiParam({ name: 'id' })
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.workerService.delete(id);
  }
}
