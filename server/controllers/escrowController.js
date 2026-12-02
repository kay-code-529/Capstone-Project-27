import { asyncHandler } from '../middleware/errors.js';

export function createEscrowController(service) {
  return {
    create: asyncHandler(async (req, res) => {
      const simulation = await service.createEscrowSimulation(
        req.user.id,
        req.body?.propertyId,
        req.get('Idempotency-Key'),
      );
      res.status(201).json({ simulation });
    }),

    list: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listSimulations(req.user.id));
    }),

    detail: asyncHandler(async (req, res) => {
      res.status(200).json({ simulation: await service.getSimulation(req.user, req.params.id) });
    }),

    walkthrough: asyncHandler(async (req, res) => {
      const simulation = await service.updateWalkthrough(
        req.user.id,
        req.params.id,
        req.body ?? {},
      );
      res.status(200).json({ simulation });
    }),

    handover: asyncHandler(async (req, res) => {
      const simulation = await service.confirmHandover(req.user.id, req.params.id);
      res.status(200).json({ simulation });
    }),
  };
}
