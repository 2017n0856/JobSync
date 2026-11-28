import {
  IsEmail,
  IsOptional,
  IsString,
  IsEnum,
  IsObject,
  IsArray,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Country } from '../../../common/enums/country.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { IsPhoneNumber } from '../../../common/validators/phone.validator';

export class CreateWorkerDto {
  @ApiProperty({ description: 'Worker name (unique)', example: 'Shahzeb' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ enum: Country })
  @IsEnum(Country)
  @IsOptional()
  country?: Country;

  @ApiPropertyOptional({ example: '+923086676974' })
  @IsPhoneNumber()
  @IsOptional()
  phoneNumber?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({ enum: Currency })
  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @ApiPropertyOptional({ example: 'PhD Accounting & Finance' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  qualification?: string;

  @ApiPropertyOptional({ type: [String], example: ['Accounting', 'Finance'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  domains?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  specialties?: string[];

  @ApiPropertyOptional({ description: 'Bank / wallet details (stored encrypted)' })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  bankDetails?: string | null;

  @ApiPropertyOptional({ description: 'In-house worker ("Me")', default: false })
  @IsBoolean()
  @IsOptional()
  isSelf?: boolean;

  @ApiPropertyOptional({ default: true, description: 'false = archived' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ type: Object })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
