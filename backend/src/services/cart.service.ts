import { Types } from "mongoose";
import { CartModel } from "../models/cart.model";
import { MedicineModel } from "../models/medicine.model";
import { ApiError } from "../utils/apiError";
import { AddToCartDTO } from "../dtos/order.dto";

export class CartService {
  async getCart(userId: string) {
    const cart = await CartModel.findOne({ user: userId }).populate(
      "items.medicine",
      "name slug price requiresPrescription stock isActive maxQtyPerOrder imageUrl"
    );

    if (!cart) return { items: [] };

    const before = cart.items.length;
    cart.items = cart.items.filter(
      (i) => i.medicine && (i.medicine as { isActive?: boolean }).isActive !== false
    );
    if (cart.items.length !== before) await cart.save();

    return cart;
  }

  async addItem(userId: string, dto: AddToCartDTO) {
    if (!Types.ObjectId.isValid(dto.medicineId))
      throw ApiError.notFound("Medicine not found");

    const med = await MedicineModel.findOne({
      _id: dto.medicineId,
      isActive: true,
    });
    if (!med) throw ApiError.notFound("Medicine not found");
    if (med.stock < dto.quantity)
      throw ApiError.badRequest(`Only ${med.stock} units in stock`);
    if (dto.quantity > med.maxQtyPerOrder)
      throw ApiError.badRequest(
        `Maximum ${med.maxQtyPerOrder} units per order for this medicine`
      );

    let cart = await CartModel.findOne({ user: userId });
    if (!cart) cart = new CartModel({ user: userId, items: [] });

    const existing = cart.items.find(
      (i) => i.medicine.toString() === dto.medicineId
    );
    if (existing) {
      const newQty = existing.quantity + dto.quantity;
      if (newQty > med.maxQtyPerOrder)
        throw ApiError.badRequest(
          `Cart already has ${existing.quantity} , adding more exceeds the ${med.maxQtyPerOrder}-unit limit`
        );
      existing.quantity = newQty;
    } else {
      cart.items.push({
        medicine: new Types.ObjectId(dto.medicineId),
        quantity: dto.quantity,
      });
    }
    await cart.save();
    return this.getCart(userId);
  }

  async removeItem(userId: string, medicineId: string) {
    const cart = await CartModel.findOne({ user: userId });
    if (!cart) return this.getCart(userId);
    cart.items = cart.items.filter((i) => i.medicine.toString() !== medicineId);
    await cart.save();
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    await CartModel.findOneAndUpdate({ user: userId }, { items: [] });
  }

  async updateQty(userId: string, medicineId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1)
      throw ApiError.badRequest("Quantity must be at least 1");

    const med = await MedicineModel.findOne({ _id: medicineId, isActive: true });
    if (!med) throw ApiError.notFound("Medicine not found");
    if (quantity > med.maxQtyPerOrder)
      throw ApiError.badRequest(
        `Maximum ${med.maxQtyPerOrder} units per order for this medicine`
      );
    if (quantity > med.stock)
      throw ApiError.badRequest(`Only ${med.stock} units in stock`);

    const cart = await CartModel.findOne({ user: userId });
    if (!cart) throw ApiError.notFound("Cart not found");

    const item = cart.items.find((i) => i.medicine.toString() === medicineId);
    if (!item) throw ApiError.notFound("Item not in cart");

    item.quantity = quantity;
    await cart.save();
    return this.getCart(userId);
  }
}