import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ClientRepository } from '../repositories/client.repository';
import { CreateClientDto } from '../domain/dtos/create-client.dto';
import { UpdateClientDto } from '../domain/dtos/update-client.dto';
import { GetClientQueryDto } from '../domain/dtos/get-clients-query.dto';
import { ClientCredentialsDto } from '../domain/dtos/client-credentials.dto';
import { Client } from '../domain/entities/client.entity';

@Injectable()
export class ClientService {
  constructor(private readonly clientRepository: ClientRepository) {}

  async create(dto: CreateClientDto): Promise<Client> {
    if (await this.clientRepository.findByName(dto.name)) {
      throw new ConflictException(`Client with name '${dto.name}' already exists`);
    }
    return this.clientRepository.create(dto);
  }

  async findAll(filters?: GetClientQueryDto) {
    return this.clientRepository.findAll(filters);
  }

  async findById(id: number): Promise<Client> {
    const client = await this.clientRepository.findById(id);
    if (!client) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }
    return client;
  }

  async getCredentials(id: number): Promise<ClientCredentialsDto> {
    const client = await this.findById(id);
    return {
      portalUsername: client.portalUsername ?? undefined,
      portalPassword: client.portalPassword ?? undefined,
      portalUrl: client.portalUrl ?? undefined,
    };
  }

  async update(id: number, dto: UpdateClientDto): Promise<Client> {
    const existing = await this.findById(id);
    if (dto.name && dto.name !== existing.name) {
      if (await this.clientRepository.findByName(dto.name)) {
        throw new ConflictException(`Client with name '${dto.name}' already exists`);
      }
    }
    return this.clientRepository.update(id, dto);
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    const taskCount = await this.clientRepository.countTasks(id);
    if (taskCount > 0) {
      throw new ConflictException(
        `Client has ${taskCount} task(s). Delete or reassign them first.`,
      );
    }
    await this.clientRepository.delete(id);
  }
}
