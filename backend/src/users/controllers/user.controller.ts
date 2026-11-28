import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UserService } from '../services/user.service';
import { UpdatePasswordDto } from '../domain/dtos/update-password.dto';
import { CreateUserDto } from '../domain/dtos/create-user.dto';
import { AdminUpdateUserDto, ResetPasswordDto } from '../domain/dtos/admin-update-user.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../domain/entities/user.entity';
import { UserResponseType } from '../domain/types/user-response.type';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { HttpMethodGuard } from '../../common/guards/http-method.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../domain/enums/role.enum';

@ApiTags('User')
@Controller('user')
@UseGuards(JwtAuthGuard, RolesGuard, HttpMethodGuard)
@ApiBearerAuth()
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a user (admin only)' })
  @ApiResponse({ status: 409, description: 'Username or email already exists' })
  async createUser(@Body() dto: CreateUserDto): Promise<UserResponseType> {
    return await this.userService.createUser(dto);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get all users (admin only)' })
  @ApiResponse({
    status: 200,
    description: 'List of all users',
    type: [Object], // Replace with proper response type
  })
  async getAllUsers(): Promise<UserResponseType[]> {
    return await this.userService.findAllUsers();
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get user by ID (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: Object, // Replace with proper response type
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<UserResponseType> {
    return await this.userService.findUserById(id);
  }

  @Get('username/:username')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get user by username (admin only)' })
  @ApiParam({ name: 'username', description: 'Username' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: Object, // Replace with proper response type
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserByUsername(
    @Param('username') username: string,
  ): Promise<UserResponseType> {
    return await this.userService.findUserByUsername(username);
  }

  @Put(':id/password')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN, Role.EDITOR)
  @ApiOperation({ summary: 'Update user password' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'Password updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Password updated successfully' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'Current password is incorrect or new password is same as current',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updatePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePasswordDto: UpdatePasswordDto,
    @CurrentUser() me: User,
  ): Promise<{ message: string }> {
    if (me.id !== id) {
      throw new ForbiddenException('You can only change your own password. Admins can use reset-password.');
    }
    return await this.userService.updatePassword(id, updatePasswordDto);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: "Update a user's name, email, phone or role (admin only)" })
  async adminUpdate(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdminUpdateUserDto,
    @CurrentUser() me: User,
  ): Promise<UserResponseType> {
    return this.userService.adminUpdate(id, dto, me.id);
  }

  @Put(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: "Set a user's password (admin only)" })
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    return this.userService.adminResetPassword(id, dto.newPassword);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User deleted successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'User deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() me: User,
  ): Promise<{ message: string }> {
    return await this.userService.deleteUserGuarded(id, me.id);
  }

  @Delete('username/:username')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete user by username' })
  @ApiParam({ name: 'username', description: 'Username' })
  @ApiResponse({
    status: 200,
    description: 'User deleted successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'User deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUserByUsername(
    @Param('username') username: string,
    @CurrentUser() me: User,
  ): Promise<{ message: string }> {
    const user = await this.userService.findUserByUsername(username);
    return await this.userService.deleteUserGuarded(user.id, me.id);
  }
}
