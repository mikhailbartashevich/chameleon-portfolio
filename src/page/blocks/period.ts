import type { Role } from "../../../shared/profile.ts";

type Period = Pick<Role, "from" | "to">;

const format = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
/** Months since year 0, for a date written as "2024-08". */
function toMonths(date: string): number {
  const [year = 0, month = 1] = date.split("-").map(Number);
  return year * 12 + month - 1;
}
const formatMonth = (date: string) => format.format(new Date(`${date}-01T00:00:00Z`));

export const formatPeriod = ({ from, to }: Period): string =>
  `${formatMonth(from)} – ${to ? formatMonth(to) : "now"}`;

/** Counts both the first and the last month. */
export const monthsIn = ({ from, to }: Period, today = new Date()): number =>
  toMonths(to ?? today.toISOString().slice(0, 7)) - toMonths(from) + 1;
