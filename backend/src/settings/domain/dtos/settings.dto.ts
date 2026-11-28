import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SettingsDto {
  @ApiProperty({ type: [String], example: ['Assignment', 'Quiz'] })
  taskTypes: string[];

  @ApiProperty({
    description:
      'Fallback rates: PKR for 1 unit of each currency, used only when live rates cannot be fetched.',
    example: { AUD: 185, KWD: 905 },
  })
  exchangeRates: Record<string, number>;
}

export class UpdateSettingsDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(50, { each: true })
  taskTypes?: string[];

  @ApiPropertyOptional({ type: Object, example: { AUD: 185 } })
  @IsOptional()
  @IsObject()
  exchangeRates?: Record<string, number | null>;
}
