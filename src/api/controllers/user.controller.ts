import { Request, Response } from 'express';
import { getParam } from '../params';
import { NotFoundError } from '../errors';
import { AppDependencies } from '../../data/app-dependencies';
import { CreateUserSchema } from '../../validation/user.schema';

export class UserController {
  constructor(private readonly deps: AppDependencies) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = CreateUserSchema.parse(req.body);
    const user = await this.deps.users.create(body);
    res.status(201).json(user);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getParam(req, 'userId');
    const user = await this.deps.users.findById(userId);
    if (!user) {
      throw new NotFoundError(`User not found: ${userId}`);
    }
    res.json(user);
  };
}
