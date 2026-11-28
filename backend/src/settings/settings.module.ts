import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Setting } from './domain/entities/setting.entity';
import { SettingsService } from './services/settings.service';
import { FxService } from './services/fx.service';
import { SettingsController } from './controllers/settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Setting])],
  controllers: [SettingsController],
  providers: [SettingsService, FxService],
  exports: [SettingsService, FxService],
})
export class SettingsModule {}
