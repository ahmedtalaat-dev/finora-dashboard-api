import { notFound } from "../../utils/apiError";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination.js";
import { Notification } from "./notificationModel.js";

export const notificationService = {
  async list(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(
      query,
      ["createdAt"],
      "createdAt",
    );
    const filter: Record<string, unknown> = { userId };
    if (query.unreadOnly === "true") {
      filter.isRead = false;
    }

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
      unreadCount,
    };
  },

  async markAsRead(userId: string, notificationId: string) {
    const updated = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true },
    );
    if (!updated) throw notFound("Notification not found");
    return updated;
  },

  async markAllAsRead(userId: string) {
    await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
    );
  },
};
