import { Response, Request } from "express";
import { OrderService } from "../services/order.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok, created } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new OrderService();

export class OrderController {
  checkout = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.checkout(req.user!.id, req.body);
    return created(res, { order }, "Order placed successfully");
  });

  listMine = asyncHandler(async (req: AuthRequest, res: Response) => {
    const orders = await service.listMine(req.user!.id);
    return ok(res, { orders });
  });

  getOne = asyncHandler(async (req: AuthRequest, res: Response) => {
    const isAdmin = req.user!.role === "admin";
    const order = await service.getById(req.params.id, req.user!.id, isAdmin);
    return ok(res, { order });
  });

  trackPublic = asyncHandler(async (req: Request, res: Response) => {
    const order = await service.getByTrackingNumber(req.params.trackingNumber);
    return ok(res, { order });
  });

  // Fixed: was calling OrderService.updateContactPhone as a static method.
  // It must go through the `service` instance, same as every other action here.
  updateContactPhone = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.updateContactPhone(
      req.params.id,
      req.user!.id,
      req.body.contactPhone
    );
    return ok(res, { order }, "Contact number updated");
  });

  advance = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.advance(req.params.id, req.body, req.user!.id);
    return ok(res, { order }, `Order advanced to ${order.status}`);
  });

  cancelByCustomer = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.cancelByCustomer(
      req.params.id,
      req.user!.id,
      req.body.reason
    );
    return ok(res, { order }, "Order cancelled");
  });

  cancelByAdmin = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.cancelByAdmin(
      req.params.id,
      req.user!.id,
      req.body.reason
    );
    return ok(res, { order }, "Order cancelled");
  });

  adminList = asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const status = req.query.status as string | undefined;
    const result = await service.adminList(page, limit, status);
    return ok(res, result);
  });
}