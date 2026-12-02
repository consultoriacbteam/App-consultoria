import { db } from "@/server/db/client";
import { dayWindow } from "./rules";
export async function productivitySummary(businessId: string, now = new Date()) {
  const { start, end } = dayWindow(now);
  const active = { businessId, status: "OPEN" as const, contact: { archivedAt: null, doNotContact: false } };
  const pending = { status: "PENDING" as const, opportunity: active };
  const [today, completed, totalPending, overdue, followups, withoutAction, open] = await Promise.all([
    db.commercialTask.count({ where: { opportunity: { businessId }, status: { not: "CANCELED" }, dueAt: { gte: start, lt: end } } }),
    db.commercialTask.count({ where: { opportunity: { businessId }, status: "COMPLETED", completedAt: { gte: start, lt: end } } }),
    db.commercialTask.count({ where: pending }),
    db.commercialTask.count({ where: { ...pending, dueAt: { lt: now } } }),
    db.commercialTask.count({ where: { ...pending, kind: "FOLLOW_UP", dueAt: { gte: start, lt: end } } }),
    db.opportunity.count({ where: { ...active, tasks: { none: { status: "PENDING" } } } }),
    db.opportunity.findMany({ where: active, select: { contactId: true, contact: { select: { name: true } }, events: { where: { kind: "interaction" }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }], take: 1 } } }),
  ]);
  const waiting = open.filter(o => o.events[0]?.direction === "outbound" && o.events[0]?.awaitingReply);
  return { today, completed, totalPending, overdue, followups, withoutAction, waiting };
}
