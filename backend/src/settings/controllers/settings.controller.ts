import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { HttpMethodGuard } from '../../common/guards/http-method.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../users/domain/enums/role.enum';
import { SettingsService } from '../services/settings.service';
import { FxService, LiveRates } from '../services/fx.service';
import { SettingsDto, UpdateSettingsDto } from '../domain/dtos/settings.dto';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('settings')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly fx: FxService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Task types and fallback exchange rates' })
  @ApiResponse({ status: 200, type: SettingsDto })
  get(): Promise<SettingsDto> {
    return this.settings.getAll();
  }

  @Get('live-rates')
  @ApiOperation({ summary: 'Current live exchange rates to PKR (cached for 1 hour)' })
  liveRates(): Promise<LiveRates> {
    return this.fx.liveRates();
  }

  @Put()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update settings (admin only). Send only the keys you change.' })
  @ApiResponse({ status: 200, type: SettingsDto })
  update(@Body() dto: UpdateSettingsDto): Promise<SettingsDto> {
    return this.settings.update(dto);
  }
}
