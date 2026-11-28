import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GetClientQueryDto } from '../domain/dtos/get-clients-query.dto';
import { Client } from '../domain/entities/client.entity';
import { Task } from '../../task/domain/entities/task.entity';

// Note: no @LogQuery() here; it logs call arguments, which include portal credentials.
@Injectable()
export class ClientRepository {
  constructor(
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  async create(data: Partial<Client>): Promise<Client> {
    const client = await this.clientRepository.save(this.clientRepository.create(data));
    return this.findById(client.id);
  }

  async findById(id: number): Promise<Client | null> {
    return this.clientRepository.findOne({ where: { id }, relations: ['institute'] });
  }

  async findByName(name: string): Promise<Client | null> {
    return this.clientRepository.findOne({ where: { name } });
  }

  async findAll(filters: GetClientQueryDto = {}) {
    const qb = this.clientRepository
      .createQueryBuilder('client')
      .leftJoinAndSelect('client.institute', 'institute');

    if (filters.name) {
      qb.andWhere('client.name ILIKE :name', { name: `%${filters.name}%` });
    }
    if (filters.country) {
      qb.andWhere('client.country::text ILIKE :country', { country: `%${filters.country}%` });
    }
    if (filters.instituteId) {
      qb.andWhere('client.instituteId = :instituteId', { instituteId: filters.instituteId });
    }
    if (filters.instituteName) {
      qb.andWhere('institute.name ILIKE :instituteName', {
        instituteName: `%${filters.instituteName}%`,
      });
    }

    const active = filters.active ?? 'true';
    if (active !== 'all') {
      qb.andWhere('client.isActive = :isActive', { isActive: active === 'true' });
    }
    if (filters.hasPendingPayment) {
      const exists = `EXISTS (SELECT 1 FROM task t WHERE t.client_id = client.id
        AND t.amount > t.received_amount AND t.status <> 'cancelled')`;
      qb.andWhere(filters.hasPendingPayment === 'true' ? exists : `NOT ${exists}`);
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const [clients, total] = await qb
      .orderBy('client.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { clients, total, page, limit };
  }

  async update(id: number, data: Partial<Client>): Promise<Client | null> {
    // save() (not update()) so column transformers run on the merged entity
    const existing = await this.clientRepository.findOne({ where: { id } });
    if (!existing) return null;
    await this.clientRepository.save(this.clientRepository.merge(existing, data));
    return this.findById(id);
  }

  /** remove() (not delete()) so the audit log records the deletion. */
  async delete(id: number): Promise<boolean> {
    const existing = await this.clientRepository.findOne({ where: { id } });
    if (!existing) return false;
    await this.clientRepository.remove(existing);
    return true;
  }

  async countTasks(clientId: number): Promise<number> {
    return this.taskRepository.count({ where: { clientId } });
  }
}
