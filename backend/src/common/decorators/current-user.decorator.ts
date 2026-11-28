import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../../users/domain/entities/user.entity';

/** The signed-in user (set by JwtAuthGuard). */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => ctx.switchToHttp().getRequest().user,
);
