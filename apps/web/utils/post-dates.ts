const KST = 9 * 60 * 60 * 1000;

/**
 * Day of a date in Korea, as `YYYY-MM-DD`.
 */
export function toDay(date: Date): string {
  return new Date(date.getTime() + KST).toISOString().slice(0, 10);
}

/**
 * Turn a `YYYY-MM-DD` day into a date.
 *
 * Today keeps the current time, so posts of the same day stay in order. Any
 * other day is stored as midnight UTC, which is the same day in Korea.
 */
export function fromDay(day: string, now = new Date()): Date {
  return day === toDay(now) ? now : new Date(`${day}T00:00:00Z`);
}

interface PostDates {
  created_at: Date;
  updated_at: Date;
}

interface DateChange {
  /** Day of the post, as `YYYY-MM-DD`. */
  date: string;
  /** Show the post as updated now. */
  markUpdated: boolean;
}

/**
 * Work out the dates of a post when it is saved.
 *
 * Saving alone does not touch them, so fixing a typo does not make an old post
 * look new. A post that was never marked as updated keeps equal dates.
 */
export function changeDates(
  current: PostDates,
  { date, markUpdated }: DateChange,
  now = new Date(),
): PostDates {
  const created_at =
    toDay(current.created_at) === date
      ? current.created_at
      : fromDay(date, now);

  const untouched =
    current.updated_at.getTime() === current.created_at.getTime();
  const updated_at = markUpdated
    ? now
    : untouched
      ? created_at
      : current.updated_at;

  return {
    created_at,
    updated_at: updated_at < created_at ? created_at : updated_at,
  };
}
