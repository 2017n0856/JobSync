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
import { ClientService } from '../services/client.service';
import { CreateClientDto } from '../domain/dtos/create-client.dto';
import { UpdateClientDto } from '../domain/dtos/update-client.dto';
import { GetClientQueryDto } from '../domain/dtos/get-clients-query.dto';
import { ClientCredentialsDto } from '../domain/dtos/client-credentials.dto';
import { Client } from '../domain/entities/client.entity';
import { TaskStatsService } from '../../task/services/task-stats.service';
import { TaskSummaryDto } from '../../task/domain/dtos/task-summary.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { HttpMethodGuard } from '../../common/guards/http-method.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../users/domain/enums/role.enum';

@ApiTags('Client')
@ApiBearerAuth()
@Controller('client')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class ClientController {
  constructor(
    private readonly clientService: ClientService,
    private readonly taskStats: TaskStatsService,
  ) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a client' })
  @ApiResponse({ status: 201, type: Client })
  @ApiResponse({ status: 409, description: 'Client name already exists' })
  async create(@Body() dto: CreateClientDto): Promise<Client> {
    return this.clientService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List clients with filters and pagination' })
  async findAll(@Query() filters: GetClientQueryDto) {
    return this.clientService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a client' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 404, description: 'Client not found' })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<Client> {
    return this.clientService.findById(id);
  }

  @Get(':id/summary')
  @ApiOperation({ summary: 'Totals for this client: tasks, billed, received, outstanding' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: TaskSummaryDto })
  async summary(@Param('id', ParseIntPipe) id: number): Promise<TaskSummaryDto> {
    await this.clientService.findById(id);
    return this.taskStats.summary({ clientId: id });
  }

  @Get(':id/credentials')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get decrypted student portal credentials (admin only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: ClientCredentialsDto })
  async getCredentials(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ClientCredentialsDto> {
    return this.clientService.getCredentials(id);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.EDITOR)
  @ApiOperation({ summary: 'Update a client' })
  @ApiParam({ name: 'id' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClientDto,
  ): Promise<Client> {
    return this.clientService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a client (blocked if the client has tasks)' })
  @ApiParam({ name: 'id' })
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.clientService.delete(id);
  }
}
