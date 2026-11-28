import { ApiPropertyOptional } from '@nestjs/swagger';

export class ClientCredentialsDto {
  @ApiPropertyOptional()
  portalUsername?: string;

  @ApiPropertyOptional()
  portalPassword?: string;

  @ApiPropertyOptional()
  portalUrl?: string;
}
