import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskController } from './controllers/task.controller';
import { TaskService } from './services/task.service';
import { TaskRepository } from './repositories/task.repository';
import { TaskStatsService } from './services/task-stats.service';
import { SettingsModule } from '../settings/settings.module';
import { Task } from './domain/entities/task.entity';
import { Client } from '../client/domain/entities/client.entity';
import { Worker } from '../worker/domain/entities/worker.entity';

@Module({
  imports: [SettingsModule, TypeOrmModule.forFeature([Task, Client, Worker])],
  controllers: [TaskController],
  providers: [TaskService, TaskRepository, TaskStatsService],
  exports: [TaskService, TaskRepository, TaskStatsService],
})
export class TaskModule {}
