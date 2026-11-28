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
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TaskService } from '../services/task.service';
import { CreateTaskDto } from '../domain/dtos/create-task.dto';
import { UpdateTaskDto } from '../domain/dtos/update-task.dto';
import { GetTaskQueryDto } from '../domain/dtos/get-tasks-query.dto';
import { Task } from '../domain/entities/task.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { HttpMethodGuard } from '../../common/guards/http-method.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../users/domain/enums/role.enum';

@ApiTags('Task')
@ApiBearerAuth()
@Controller('task')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a task' })
  @ApiResponse({ status: 400, description: 'Client or worker does not exist' })
  async create(@Body() dto: CreateTaskDto): Promise<Task> {
    return this.taskService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List tasks with filters, sorting and pagination' })
  async findAll(@Query() filters: GetTaskQueryDto) {
    return this.taskService.findAll(filters);
  }

  @Get('export')
  @ApiOperation({ summary: 'Download matching tasks as CSV (same filters as the list, no paging)' })
  async export(@Query() filters: GetTaskQueryDto, @Res() res: Response): Promise<void> {
    const csv = await this.taskService.exportCsv(filters);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tasks-${stamp}.csv"`);
    res.send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<Task> {
    return this.taskService.findById(id);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.EDITOR)
  @ApiOperation({ summary: 'Update a task' })
  @ApiParam({ name: 'id' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskDto,
  ): Promise<Task> {
    return this.taskService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiParam({ name: 'id' })
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.taskService.delete(id);
  }
}
