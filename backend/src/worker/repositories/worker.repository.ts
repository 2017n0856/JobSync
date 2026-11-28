import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GetWorkerQueryDto } from '../domain/dtos/get-workers-query.dto';
import { Worker } from '../domain/entities/worker.entity';
import { Task } from '../../task/domain/entities/task.entity';

@Injectable()
export class WorkerRepository {
  constructor(
    @InjectRepository(Worker)
    private readonly workerRepository: Repository<Worker>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  async create(data: Partial<Worker>): Promise<Worker> {
    const worker = await this.workerRepository.save(this.workerRepository.create(data));
    return this.findById(worker.id);
  }

  async findById(id: number): Promise<Worker | null> {
    return this.workerRepository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<Worker | null> {
    return this.workerRepository.findOne({ where: { name } });
  }

  async findByPhone(phoneNumber: string): Promise<Worker | null> {
    return this.workerRepository.findOne({ where: { phoneNumber } });
  }

  async findAll(filters: GetWorkerQueryDto = {}) {
    const qb = this.workerRepository.createQueryBuilder('worker');

    if (filters.name) {
      qb.andWhere('worker.name ILIKE :name', { name: `%${filters.name}%` });
    }
    if (filters.country) {
      qb.andWhere('worker.country::text ILIKE :country', { country: `%${filters.country}%` });
    }
    if (filters.specialty) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM unnest(worker.specialties) s WHERE s ILIKE :specialty)`,
        { specialty: `%${filters.specialty}%` },
      );
    }

    if (filters.domain) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM unnest(worker.domains) d WHERE d ILIKE :domain)`,
        { domain: `%${filters.domain}%` },
      );
    }
    if (filters.qualification) {
      qb.andWhere('worker.qualification ILIKE :qualification', {
        qualification: `%${filters.qualification}%`,
      });
    }
    const active = filters.active ?? 'true';
    if (active !== 'all') {
      qb.andWhere('worker.isActive = :isActive', { isActive: active === 'true' });
    }
    if (filters.hasUnpaid) {
      const exists = `EXISTS (SELECT 1 FROM task t WHERE t.worker_id = worker.id
        AND t.worker_budget > t.worker_paid_amount AND t.status <> 'cancelled')`;
      qb.andWhere(filters.hasUnpaid === 'true' ? exists : `NOT ${exists}`);
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const [workers, total] = await qb
      .orderBy('worker.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { workers, total, page, limit };
  }

  async update(id: number, data: Partial<Worker>): Promise<Worker | null> {
    // save() (not update()) so column transformers run on the merged entity
    const existing = await this.workerRepository.findOne({ where: { id } });
    if (!existing) return null;
    await this.workerRepository.save(this.workerRepository.merge(existing, data));
    return this.findById(id);
  }

  /** remove() (not delete()) so the audit log records the deletion. */
  async delete(id: number): Promise<boolean> {
    const existing = await this.workerRepository.findOne({ where: { id } });
    if (!existing) return false;
    await this.workerRepository.remove(existing);
    return true;
  }

  async countTasks(workerId: number): Promise<number> {
    return this.taskRepository.count({ where: { workerId } });
  }
}
