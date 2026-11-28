import {
  IsEmail,
  IsOptional,
  IsString,
  IsEnum,
  IsInt,
  IsObject,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Country } from '../../../common/enums/country.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { IsPhoneNumber } from '../../../common/validators/phone.validator';

export class CreateClientDto {
  @ApiProperty({ description: 'Client name (unique)', example: 'Ahsan' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ enum: Country })
  @IsEnum(Country)
  @IsOptional()
  country?: Country;

  @ApiPropertyOptional({ example: '+61412345678' })
  @IsPhoneNumber()
  @IsOptional()
  phoneNumber?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({ enum: Currency, description: 'Default currency for new tasks' })
  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  instituteId?: number | null;

  @ApiPropertyOptional({ description: 'Student portal username (stored encrypted)' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  portalUsername?: string | null;

  @ApiPropertyOptional({ description: 'Student portal password (stored encrypted)' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  portalPassword?: string | null;

  @ApiPropertyOptional({ example: 'lms.auk.edu.kw' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  portalUrl?: string | null;

  @ApiPropertyOptional({ default: true, description: 'false = archived' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ type: Object })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
