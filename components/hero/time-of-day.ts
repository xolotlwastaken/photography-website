export const TIME_OF_DAY_OPTIONS = ["morning", "afternoon", "evening", "night"] as const;

export type TimeOfDay = (typeof TIME_OF_DAY_OPTIONS)[number];

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};
