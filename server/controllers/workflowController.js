import { asyncHandler } from '../middleware/errors.js';

export function createWorkflowController(service) {
  return {
    listViewingRequests: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listViewingRequests(req.user, req.query));
    }),

    createViewingRequest: asyncHandler(async (req, res) => {
      const request = await service.createViewingRequest(req.user.id, req.body ?? {});
      res.status(201).json({ request });
    }),

    askLandlord: asyncHandler(async (req, res) => {
      res.status(201).json(await service.askLandlord(req.user.id, req.body ?? {}));
    }),

    respondToRequest: asyncHandler(async (req, res) => {
      const request = await service.respondToRequest(
        req.user.id,
        req.params.id,
        req.body?.action,
      );
      res.status(200).json({ request });
    }),

    rescheduleRequest: asyncHandler(async (req, res) => {
      const request = await service.rescheduleRequest(req.user.id, req.params.id, req.body ?? {});
      res.status(200).json({ request });
    }),

    cancelRequest: asyncHandler(async (req, res) => {
      const request = await service.cancelRequest(req.user.id, req.params.id);
      res.status(200).json({ request });
    }),

    listInspections: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listInspections(req.user, req.query));
    }),

    inspectionQueue: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listInspectionQueue(req.user, req.query));
    }),

    claimInspection: asyncHandler(async (req, res) => {
      const inspection = await service.claimInspection(req.user.id, req.body?.propertyId);
      res.status(201).json({ inspection });
    }),

    inspectionDetail: asyncHandler(async (req, res) => {
      res.status(200).json({ inspection: await service.getInspection(req.user, req.params.id) });
    }),

    completeInspection: asyncHandler(async (req, res) => {
      const inspection = await service.completeInspection(
        req.user.id,
        req.params.id,
        req.body ?? {},
      );
      res.status(200).json({ inspection });
    }),

    requestInspectionChanges: asyncHandler(async (req, res) => {
      const inspection = await service.requestInspectionChanges(
        req.user.id,
        req.params.id,
        req.body ?? {},
      );
      res.status(200).json({ inspection });
    }),

    overview: asyncHandler(async (req, res) => {
      res.status(200).json(await service.getOverview(req.user));
    }),

    duplicates: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listDuplicates(req.query));
    }),

    resolveDuplicate: asyncHandler(async (req, res) => {
      const duplicate = await service.resolveDuplicate(
        req.user.id,
        req.params.id,
        req.body?.decision,
        req.body?.reason,
      );
      res.status(200).json({ duplicate });
    }),

    highRisk: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listHighRisk(req.query));
    }),

    resolveHighRisk: asyncHandler(async (req, res) => {
      const property = await service.resolveHighRisk(
        req.user.id,
        req.params.id,
        req.body?.reason,
      );
      res.status(200).json({ property });
    }),

    verifyProperty: asyncHandler(async (req, res) => {
      const property = await service.verifyProperty(
        req.user.id,
        req.params.id,
        req.body?.reason,
      );
      res.status(200).json({ property });
    }),

    rejectProperty: asyncHandler(async (req, res) => {
      const property = await service.rejectProperty(
        req.user.id,
        req.params.id,
        req.body?.reason,
      );
      res.status(200).json({ property });
    }),

    createReport: asyncHandler(async (req, res) => {
      const report = await service.submitReport(req.user.id, req.body ?? {});
      res.status(201).json({ report });
    }),

    listReports: asyncHandler(async (req, res) => {
      res.status(200).json(await service.listReports(req.user, req.query));
    }),

    reportDetail: asyncHandler(async (req, res) => {
      res.status(200).json({ report: await service.getReport(req.user, req.params.id) });
    }),

    updateReportStatus: asyncHandler(async (req, res) => {
      const report = await service.updateReportStatus(
        req.user.id,
        req.params.id,
        req.body?.status,
        req.body?.note,
      );
      res.status(200).json({ report });
    }),
  };
}
