import { Controller, Get, Module, Query, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { In, Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';
import { AuditSubscriber } from './audit.subscriber';
import { User } from '../users/domain/entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { HttpMethodGuard } from '../common/guards/http-method.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/domain/enums/role.enum';
import { PaginationQueryDto } from '../common/dtos/pagination-query.dto';

const ENTITIES = ['task', 'client', 'worker', 'institute', 'payment', 'setting'] as const;

class GetAuditQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ENTITIES })
  @IsOptional()
  @IsIn(ENTITIES)
  entity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  entityId?: string;
}

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
class AuditController {
  constructor(
    @InjectRepository(AuditLog) private readonly repo: Repository<AuditLog>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Change history, newest first (admin only)' })
  async list(@Query() q: GetAuditQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Record<string, string> = {};
    if (q.entity) where.entity = q.entity;
    if (q.entityId) where.entityId = q.entityId;
    const [rows, total] = await this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const ids = [...new Set(rows.map((r) => r.userId).filter((v): v is number => !!v))];
    const names = new Map(
      (ids.length ? await this.users.find({ where: { id: In(ids) } }) : []).map((u) => [u.id, u.name]),
    );
    return {
      entries: rows.map((r) => ({ ...r, userName: r.userId ? names.get(r.userId) ?? `#${r.userId}` : null })),
      total,
      page,
      limit,
    };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog, User])],
  controllers: [AuditController],
  providers: [AuditSubscriber],
})
export class AuditModule {}
