import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from '../domain/entities/setting.entity';
import { SettingsDto, UpdateSettingsDto } from '../domain/dtos/settings.dto';
import { Currency } from '../../common/enums/currency.enum';
import { TaskType } from '../../common/enums/task-type.enum';

const CURRENCIES = Object.values(Currency) as string[];

/** Used when a key has never been saved (the migration seeds the real values). */
const DEFAULTS: SettingsDto = {
  taskTypes: Object.values(TaskType),
  exchangeRates: {},
};

const isPositive = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;

@Injectable()
export class SettingsService {
  constructor(@InjectRepository(Setting) private readonly repo: Repository<Setting>) {}

  async getAll(): Promise<SettingsDto> {
    const rows = await this.repo.find();
    const byKey = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return {
      taskTypes: (byKey.taskTypes as string[]) ?? DEFAULTS.taskTypes,
      exchangeRates: (byKey.exchangeRates as Record<string, number>) ?? DEFAULTS.exchangeRates,
    };
  }

  async getTaskTypes(): Promise<string[]> {
    const row = await this.repo.findOne({ where: { key: 'taskTypes' } });
    return (row?.value as string[]) ?? DEFAULTS.taskTypes;
  }

  async update(dto: UpdateSettingsDto): Promise<SettingsDto> {
    const toSave: Setting[] = [];

    if (dto.taskTypes) {
      const types = dto.taskTypes.map((t) => t.trim()).filter(Boolean);
      if (new Set(types.map((t) => t.toLowerCase())).size !== types.length) {
        throw new BadRequestException('Task types must be unique');
      }
      toSave.push(this.repo.create({ key: 'taskTypes', value: types }));
    }

    if (dto.exchangeRates) {
      const rates: Record<string, number> = {};
      for (const [cur, rate] of Object.entries(dto.exchangeRates)) {
        if (!CURRENCIES.includes(cur)) throw new BadRequestException(`Unknown currency '${cur}'`);
        if (rate === null || rate === undefined) continue; // cleared
        if (!isPositive(rate)) throw new BadRequestException(`Rate for ${cur} must be a positive number`);
        rates[cur] = rate;
      }
      rates.PKR = 1;
      toSave.push(this.repo.create({ key: 'exchangeRates', value: rates }));
    }

    if (toSave.length) await this.repo.save(toSave);
    return this.getAll();
  }
}
