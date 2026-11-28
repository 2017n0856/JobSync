import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { UpdatePasswordDto } from '../domain/dtos/update-password.dto';
import { CreateUserDto } from '../domain/dtos/create-user.dto';
import { AdminUpdateUserDto } from '../domain/dtos/admin-update-user.dto';
import { Role } from '../domain/enums/role.enum';
import { User } from '../domain/entities/user.entity';
import { UserResponseType } from '../domain/types/user-response.type';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUser(dto: CreateUserDto): Promise<UserResponseType> {
    if (await this.userRepository.findByUsername(dto.username)) {
      throw new ConflictException('User with this username already exists');
    }
    if (dto.email && (await this.userRepository.findByEmail(dto.email))) {
      throw new ConflictException('User with this email already exists');
    }
    const user = await this.userRepository.create({
      ...dto,
      role: dto.role ?? Role.VIEWER,
      password: await bcrypt.hash(dto.password, 10),
    });
    return this.mapToResponseType(user);
  }

  async findAllUsers(): Promise<UserResponseType[]> {
    const users = await this.userRepository.findAll();
    return users.map((user) => this.mapToResponseType(user));
  }

  async findUserById(id: number): Promise<UserResponseType> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.mapToResponseType(user);
  }

  async findUserByUsername(username: string): Promise<UserResponseType> {
    const user = await this.userRepository.findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.mapToResponseType(user);
  }

  async updatePassword(
    userId: number,
    updatePasswordDto: UpdatePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      updatePasswordDto.currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Check if new password is different from current password
    const isNewPasswordSame = await bcrypt.compare(
      updatePasswordDto.newPassword,
      user.password,
    );
    if (isNewPasswordSame) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(
      updatePasswordDto.newPassword,
      10,
    );

    // Update password
    await this.userRepository.update(userId, { password: hashedNewPassword });

    return { message: 'Password updated successfully' };
  }

  /** Admin edits another user's name, email, phone or role. */
  async adminUpdate(id: number, dto: AdminUpdateUserDto, actingUserId: number): Promise<UserResponseType> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('User not found');
    if (id === actingUserId && dto.role && dto.role !== Role.ADMIN) {
      throw new BadRequestException("You can't remove your own admin role");
    }
    if (dto.role && dto.role !== Role.ADMIN && user.role === Role.ADMIN) {
      await this.assertAnotherAdmin(id);
    }
    if (dto.email && dto.email !== user.email) {
      const other = await this.userRepository.findByEmail(dto.email);
      if (other && other.id !== id) throw new ConflictException('User with this email already exists');
    }
    const updated = await this.userRepository.update(id, dto);
    return this.mapToResponseType(updated);
  }

  /** Admin sets a new password without knowing the old one. */
  async adminResetPassword(id: number, newPassword: string): Promise<{ message: string }> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('User not found');
    await this.userRepository.update(id, { password: await bcrypt.hash(newPassword, 10) });
    return { message: 'Password reset' };
  }

  async deleteUserGuarded(id: number, actingUserId: number): Promise<{ message: string }> {
    if (id === actingUserId) throw new BadRequestException("You can't delete your own account");
    const user = await this.userRepository.findById(id);
    if (user?.role === Role.ADMIN) await this.assertAnotherAdmin(id);
    return this.deleteUser(id);
  }

  /** Never leave the app without an admin. */
  private async assertAnotherAdmin(exceptId: number) {
    const admins = (await this.userRepository.findAll()).filter((u) => u.role === Role.ADMIN && u.id !== exceptId);
    if (admins.length === 0) throw new BadRequestException('There must be at least one admin');
  }

  async deleteUser(id: number): Promise<{ message: string }> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const deleted = await this.userRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException('Failed to delete user');
    }

    return { message: 'User deleted successfully' };
  }

  async deleteUserByUsername(username: string): Promise<{ message: string }> {
    const user = await this.userRepository.findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const deleted = await this.userRepository.delete(user.id);
    if (!deleted) {
      throw new NotFoundException('Failed to delete user');
    }

    return { message: 'User deleted successfully' };
  }

  private mapToResponseType(user: User): UserResponseType {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      username: user.username,
      role: user.role,
      metadata: user.metadata,
    };
  }
}
