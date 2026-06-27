import { Injectable, NestMiddleware } from '@nestjs/common';
import { MikroORM } from '@mikro-orm/core';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class MikroOrmRequestContextMiddleware implements NestMiddleware {
  constructor(private readonly orm: MikroORM) {}

  use(req: Request, res: Response, next: NextFunction) {
    this.orm.em.fork();
    next();
  }
}
