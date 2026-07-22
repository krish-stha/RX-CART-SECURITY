import { Types } from "mongoose";
import { OrderModel } from "../models/order.model";
import { UserModel } from "../models/user.model";
import { MedicineModel } from "../models/medicine.model";
import { PrescriptionModel } from "../models/prescription.model";

const REVENUE_STATUSES = ["PAID", "SHIPPED", "DELIVERED"];

export class AnalyticsService {
  async overview() {
    const since = new Date();
    since.setDate(since.getDate() - 29);
    since.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      totalUsers,
      activeMedicines,
      pendingRx,
      revenueAgg,
      statusAgg,
      dailyAgg,
      topAgg,
      roleAgg,
    ] = await Promise.all([
      OrderModel.countDocuments(),
      UserModel.countDocuments(),
      MedicineModel.countDocuments({ isActive: true }),
      PrescriptionModel.countDocuments({ status: "PENDING" }),

      OrderModel.aggregate([
        { $match: { status: { $in: REVENUE_STATUSES } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),

      OrderModel.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),

      OrderModel.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [
                  { $in: ["$status", REVENUE_STATUSES] },
                  "$totalAmount",
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      OrderModel.aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.name",
            units: { $sum: "$items.quantity" },
            revenue: {
              $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
            },
          },
        },
        { $sort: { units: -1 } },
        { $limit: 5 },
      ]),

      UserModel.aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
    ]);

    // Fill the 30-day series so the chart has no gaps
    const dailyMap = new Map(
      dailyAgg.map((d: { _id: string; orders: number; revenue: number }) => [
        d._id,
        d,
      ])
    );
    const daily: { date: string; orders: number; revenue: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const entry = dailyMap.get(key);
      daily.push({
        date: key.slice(5), // MM-DD
        orders: entry?.orders ?? 0,
        revenue: entry?.revenue ?? 0,
      });
    }

    const statusBreakdown: Record<string, number> = {};
    for (const s of statusAgg) statusBreakdown[s._id] = s.count;

    const roleBreakdown: Record<string, number> = {};
    for (const r of roleAgg) roleBreakdown[r._id] = r.count;

    return {
      totals: {
        revenue: revenueAgg[0]?.total ?? 0,
        orders: totalOrders,
        users: totalUsers,
        activeMedicines,
        pendingPrescriptions: pendingRx,
      },
      daily,
      statusBreakdown,
      roleBreakdown,
      topProducts: topAgg.map(
        (t: { _id: string; units: number; revenue: number }) => ({
          name: t._id,
          units: t.units,
          revenue: t.revenue,
        })
      ),
    };
  }
}