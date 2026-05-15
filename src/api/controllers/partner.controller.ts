import { Request, Response } from 'express';
import { getParam } from '../params';
import { NotFoundError } from '../errors';
import { AppDependencies } from '../../data/app-dependencies';
import { CreatePartnerSchema } from '../../validation/partner.schema';

export class PartnerController {
  constructor(private readonly deps: AppDependencies) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = CreatePartnerSchema.parse(req.body);
    const partner = await this.deps.partners.create(body);
    res.status(201).json(partner);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const partnerId = getParam(req, 'partnerId');
    const partner = await this.deps.partners.findById(partnerId);
    if (!partner) {
      throw new NotFoundError(`Partner not found: ${partnerId}`);
    }
    res.json(partner);
  };
}
