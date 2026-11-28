import { Controller, Get, Module, UseGuards } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Task } from '../task/domain/entities/task.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { HttpMethodGuard } from '../common/guards/http-method.guard';
import { DashboardService } from './dashboard.service';
import { DashboardDto } from './dashboard.dto';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Cards, upcoming deadlines and last 6 months of revenue/profit' })
  @ApiResponse({ status: 200, type: DashboardDto })
  get(): Promise<DashboardDto> {
    return this.dashboard.get();
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Task])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
