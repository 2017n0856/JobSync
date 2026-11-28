import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkerController } from './controllers/worker.controller';
import { WorkerService } from './services/worker.service';
import { WorkerRepository } from './repositories/worker.repository';
import { Worker } from './domain/entities/worker.entity';
import { Task } from '../task/domain/entities/task.entity';
import { TaskModule } from '../task/task.module';

@Module({
  imports: [TaskModule, TypeOrmModule.forFeature([Worker, Task])],
  controllers: [WorkerController],
  providers: [WorkerService, WorkerRepository],
  exports: [WorkerService, WorkerRepository],
})
export class WorkerModule {}
