import { asyncHandler } from '../middleware/errors.js';

export function createPropertyController(service) {
  return {
    list: asyncHandler(async (req, res) => {
      const result = await service.listProperties(req.query, {
        page: req.query.page,
        pageSize: req.query.pageSize,
        sort: req.query.sort,
      });
      res.status(200).json(result);
    }),

    listOwn: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listOwnProperties(req.user.id, req.query));
    }),

    ownDetail: asyncHandler(async (req, res) => {
      res.status(200).json(await service.getOwnProperty(req.user.id, req.params.id));
    }),

    detail: asyncHandler(async (req, res) => {
      const property = await service.getPropertyDetail(req.params.id);
      res.status(200).json(property);
    }),

    trustReport: asyncHandler(async (req, res) => {
      const report = await service.getTrustReport(req.params.id);
      res.status(200).json(report);
    }),

    timeline: asyncHandler(async (req, res) => {
      const timeline = await service.getTimeline(req.params.id);
      res.status(200).json(timeline);
    }),

    create: asyncHandler(async (req, res) => {
      const property = await service.createProperty(req.user.id, req.body ?? {});
      res.status(201).json(property);
    }),

    update: asyncHandler(async (req, res) => {
      const property = await service.updateProperty(
        { id: req.user.id, role: req.user.role },
        req.params.id,
        req.body ?? {},
      );
      res.status(200).json(property);
    }),
  };
}
