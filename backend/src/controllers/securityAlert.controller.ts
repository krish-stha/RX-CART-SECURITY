import type {
  Request,
  Response,
} from "express";

import { SecurityAlertService } from "../services/securityAlert.service";
import type { ListSecurityAlertsQuery } from "../dtos/securityAlert.dto";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";

export class SecurityAlertController {
  private readonly service =
    new SecurityAlertService();

  list = asyncHandler(
    async (
      req: Request,
      res: Response
    ) => {
      const data =
        await this.service.list(
          req.query as unknown as
            ListSecurityAlertsQuery
        );

      return ok(
        res,
        data,
        "Security alerts retrieved"
      );
    }
  );

  markRead = asyncHandler(
    async (
      req: Request,
      res: Response
    ) => {
      const data =
        await this.service.markRead(
          req.params.id
        );

      return ok(
        res,
        data,
        "Security alert marked as read"
      );
    }
  );

  dismiss = asyncHandler(
    async (
      req: Request,
      res: Response
    ) => {
      const data =
        await this.service.dismiss(
          req.params.id
        );

      return ok(
        res,
        data,
        "Security alert dismissed"
      );
    }
  );
}