import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Actor = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest();
  const header = request.headers['x-actor'];
  return typeof header === 'string' && header.trim().length > 0 ? header.trim() : 'system';
});
