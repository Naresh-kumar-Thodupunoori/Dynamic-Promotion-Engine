import { Request, Response } from 'express';
import { getParam } from '../params';
import { NotFoundError } from '../errors';
import { AppDependencies } from '../../data/app-dependencies';
import { CreateGiftCardOrderSchema } from '../../validation/gift-card-order.schema';

export class GiftCardOrderController {
  constructor(private readonly deps: AppDependencies) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = CreateGiftCardOrderSchema.parse(req.body);
    const user = await this.deps.users.findById(body.userId);
    if (!user) {
      throw new NotFoundError(`User not found: ${body.userId}`);
    }
    const order = await this.deps.giftCardOrders.create(body);
    res.status(201).json(order);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const orderId = getParam(req, 'orderId');
    const order = await this.deps.giftCardOrders.findById(orderId);
    if (!order) {
      throw new NotFoundError(`Gift card order not found: ${orderId}`);
    }
    res.json(order);
  };

  listByUserId = async (req: Request, res: Response): Promise<void> => {
    const userId = getParam(req, 'userId');
    const user = await this.deps.users.findById(userId);
    if (!user) {
      throw new NotFoundError(`User not found: ${userId}`);
    }
    const orders = await this.deps.giftCardOrders.findByUserId(userId);
    res.json({ orders });
  };
}
