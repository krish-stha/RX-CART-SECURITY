import { Response } from "express";
import { AnalyticsService } from "../services/analytics.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new AnalyticsService();

export class AnalyticsController {
  overview = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const data = await service.overview();
    return ok(res, data);
  });
}