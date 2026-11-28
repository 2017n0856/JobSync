import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { Country } from '../../../common/enums/country.enum';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateInstituteDto {
  @ApiProperty({
    description: 'Institute name (must be unique)',
    example: 'Harvard University',
    minLength: 2,
    maxLength: 255,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    description: 'Country where the institute is located',
    enum: Country,
    example: Country.AUSTRALIA,
  })
  @IsOptional()
  @IsEnum(Country, { message: 'country must be one of the countries in the list' })
  country?: Country | null;

  @ApiPropertyOptional({
    description: 'Additional metadata as JSON',
    example: { founded: 1636, type: 'University', accreditation: 'Regional' },
  })
  @IsOptional()
  metadata?: Record<string, any>;
}
