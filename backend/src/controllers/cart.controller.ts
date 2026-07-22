import { Response } from "express";
import { CartService } from "../services/cart.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new CartService();

export class CartController {
  get = asyncHandler(async (req: AuthRequest, res: Response) => {
    const cart = await service.getCart(req.user!.id);
    return ok(res, { cart });
  });

  add = asyncHandler(async (req: AuthRequest, res: Response) => {
    const cart = await service.addItem(req.user!.id, req.body);
    return ok(res, { cart }, "Item added to cart");
  });

  remove = asyncHandler(async (req: AuthRequest, res: Response) => {
    const cart = await service.removeItem(req.user!.id, req.params.medicineId);
    return ok(res, { cart }, "Item removed");
  });

  clear = asyncHandler(async (req: AuthRequest, res: Response) => {
    await service.clearCart(req.user!.id);
    return ok(res, null, "Cart cleared");
  });

  updateQty = asyncHandler(async (req: AuthRequest, res: Response) => {
    const cart = await service.updateQty(
      req.user!.id,
      req.params.medicineId,
      Number(req.body.quantity)
    );
    return ok(res, { cart }, "Cart updated");
  });
}