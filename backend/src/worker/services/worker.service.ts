import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { WorkerRepository } from '../repositories/worker.repository';
import { CreateWorkerDto } from '../domain/dtos/create-worker.dto';
import { UpdateWorkerDto } from '../domain/dtos/update-worker.dto';
import { GetWorkerQueryDto } from '../domain/dtos/get-workers-query.dto';
import { Worker } from '../domain/entities/worker.entity';

@Injectable()
export class WorkerService {
  constructor(private readonly workerRepository: WorkerRepository) {}

  async create(dto: CreateWorkerDto): Promise<Worker> {
    if (await this.workerRepository.findByName(dto.name)) {
      throw new ConflictException(`Worker with name '${dto.name}' already exists`);
    }
    await this.assertPhoneFree(dto.phoneNumber);
    return this.workerRepository.create(dto);
  }

  async findAll(filters?: GetWorkerQueryDto) {
    return this.workerRepository.findAll(filters);
  }

  async findById(id: number): Promise<Worker> {
    const worker = await this.workerRepository.findById(id);
    if (!worker) {
      throw new NotFoundException(`Worker with ID ${id} not found`);
    }
    return worker;
  }

  async getBankDetails(id: number): Promise<{ bankDetails?: string }> {
    const worker = await this.findById(id);
    return { bankDetails: worker.bankDetails ?? undefined };
  }

  async update(id: number, dto: UpdateWorkerDto): Promise<Worker> {
    const existing = await this.findById(id);
    if (dto.name && dto.name !== existing.name) {
      if (await this.workerRepository.findByName(dto.name)) {
        throw new ConflictException(`Worker with name '${dto.name}' already exists`);
      }
    }
    if (dto.phoneNumber && dto.phoneNumber !== existing.phoneNumber) {
      await this.assertPhoneFree(dto.phoneNumber);
    }
    return this.workerRepository.update(id, dto);
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    const taskCount = await this.workerRepository.countTasks(id);
    if (taskCount > 0) {
      throw new ConflictException(
        `Worker has ${taskCount} task(s). Reassign them first.`,
      );
    }
    await this.workerRepository.delete(id);
  }

  /** Names like "Awais" / "Awais2" can be different people, but a phone number is one person. */
  private async assertPhoneFree(phoneNumber?: string): Promise<void> {
    if (!phoneNumber) return;
    const other = await this.workerRepository.findByPhone(phoneNumber);
    if (other) {
      throw new ConflictException(
        `Phone number already used by worker '${other.name}'`,
      );
    }
  }
}
