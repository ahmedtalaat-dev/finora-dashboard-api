export type BillingCycle = "weekly" | "monthly" | "yearly";

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function addMonthsClamped(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;

  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return new Date(
    Date.UTC(
      targetYear,
      normalizedMonth,
      clampedDay,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

export function calculateNextPaymentDate(
  currentDate: Date,
  billingCycle: BillingCycle,
): Date {
  switch (billingCycle) {
    case "weekly":
      return addDays(currentDate, 7);
    case "monthly":
      return addMonthsClamped(currentDate, 1);
    case "yearly":
      return addMonthsClamped(currentDate, 12);
  }
}

export type DashboardDateRange =
  | "this_week"
  | "this_month"
  | "last_month"
  | "this_year"
  | "custom";

export function resolveDateRange(
  range: DashboardDateRange = "this_month",
  customStart?: string,
  customEnd?: string,
): { start: Date; end: Date } {
  const now = new Date();
  const todayEnd = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );

  switch (range) {
    case "this_week": {
      const dayOfWeek = now.getUTCDay();
      const start = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - dayOfWeek,
          0,
          0,
          0,
          0,
        ),
      );
      return { start, end: todayEnd };
    }
    case "last_month": {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0),
      );
      const end = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999),
      );
      return { start, end };
    }
    case "this_year": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
      return { start, end: todayEnd };
    }
    case "custom": {
      const parsedStart = customStart ? new Date(customStart) : undefined;
      const parsedEnd = customEnd ? new Date(customEnd) : undefined;
      if (
        parsedStart &&
        parsedEnd &&
        !Number.isNaN(parsedStart.getTime()) &&
        !Number.isNaN(parsedEnd.getTime())
      ) {
        const start = new Date(
          Date.UTC(
            parsedStart.getUTCFullYear(),
            parsedStart.getUTCMonth(),
            parsedStart.getUTCDate(),
            0,
            0,
            0,
            0,
          ),
        );
        const end = new Date(
          Date.UTC(
            parsedEnd.getUTCFullYear(),
            parsedEnd.getUTCMonth(),
            parsedEnd.getUTCDate(),
            23,
            59,
            59,
            999,
          ),
        );
        return start <= end ? { start, end } : { start: end, end: start };
      }
      // Fall back to this_month if custom bounds are omitted/invalid
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
      );
      return { start, end: todayEnd };
    }
    case "this_month":
    default: {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
      );
      return { start, end: todayEnd };
    }
  }
}
