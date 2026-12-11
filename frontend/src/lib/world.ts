// The companion's "world": time of day drives the room's light, the sky, and
// the character's default disposition (awake & bright by day, dozing at night).

export type Daypart = "morning" | "day" | "evening" | "night";

export function getDaypart(d = new Date()): Daypart {
  const h = d.getHours();
  if (h >= 5 && h < 10) return "morning";
  if (h >= 10 && h < 17) return "day";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export interface WorldLook {
  /** Window sky gradient stops, top -> bottom. */
  sky: [string, string];
  /** Translucent wash laid over the whole room for mood/light. */
  ambient: string;
  /** Warm lamp light is on in the evening and at night. */
  lampOn: boolean;
  /** Stars + moon show at night. */
  night: boolean;
  /** A short, time-aware greeting flavour for the first hello of a visit. */
  greeting: string;
}

export function worldLook(part: Daypart): WorldLook {
  switch (part) {
    case "morning":
      return {
        sky: ["#f9d9b0", "#cfe8f0"],
        ambient: "rgba(255, 218, 170, 0.10)",
        lampOn: false,
        night: false,
        greeting: "morning",
      };
    case "day":
      return {
        sky: ["#a9ddf3", "#e2f4fb"],
        ambient: "rgba(255, 255, 255, 0)",
        lampOn: false,
        night: false,
        greeting: "afternoon",
      };
    case "evening":
      return {
        sky: ["#f4a86d", "#9c5f86"],
        ambient: "rgba(255, 138, 76, 0.16)",
        lampOn: true,
        night: false,
        greeting: "evening",
      };
    case "night":
    default:
      return {
        sky: ["#1b2440", "#0a0f1f"],
        ambient: "rgba(18, 28, 66, 0.42)",
        lampOn: true,
        night: true,
        greeting: "late night",
      };
  }
}

/** How long since the companion last saw the user, in human terms. */
export function absence(lastSeen: number, now = Date.now()): {
  hours: number;
  returning: boolean;
  longGone: boolean;
} {
  const hours = (now - lastSeen) / 36e5;
  return { hours, returning: hours > 6, longGone: hours > 24 * 7 };
}
