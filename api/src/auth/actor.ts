import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { ActorType } from '@prisma/client';

export interface Actor {
  type: ActorType;
  id: string;
}

export const CurrentActor = createParamDecorator((_data: unknown, context: ExecutionContext): Actor => {
  return context.switchToHttp().getRequest().actor as Actor;
});
