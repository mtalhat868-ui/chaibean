const CAFE_HOURS = {
  weekday: {
    open: "08:00",
    lastBooking: "22:30",
    close: "23:00",
    label: "08:00 AM – 11:00 PM",
    lastBookingLabel: "10:30 PM",
  },
  weekend: {
    open: "08:00",
    lastBooking: "22:30",
    close: "23:00",
    label: "08:00 AM – 11:00 PM",
    lastBookingLabel: "10:30 PM",
  },
  sunday: {
    open: "08:00",
    lastBooking: "22:30",
    close: "23:00",
    label: "08:00 AM – 11:00 PM",
    lastBookingLabel: "10:30 PM",
  },
};

function getOpeningWindowForDate(dateStr) {
  if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (day === 0) return CAFE_HOURS.sunday;
    if (day === 5 || day === 6) return CAFE_HOURS.weekend;
  }
  return CAFE_HOURS.weekday;
}

function isWithinOperatingHours(dateStr, timeStr) {
  if (typeof timeStr !== "string" || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return false;
  }
  const [h, m] = timeStr.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return false;

  const win = getOpeningWindowForDate(dateStr);
  return timeStr >= win.open && timeStr <= win.lastBooking;
}

function getMaxAdvanceDays() {
  const parsed = Number.parseInt(process.env.MAX_ADVANCE_DAYS || "90", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 90;
  return Math.min(365, parsed);
}

function generateTimeSlots(open = "08:00", lastBooking = "22:30") {
  const [oh, om] = open.split(":").map(Number);
  const [lh, lm] = lastBooking.split(":").map(Number);
  const startMin = oh * 60 + om;
  const endMin = lh * 60 + lm;
  const slots = [];
  for (let m = startMin; m <= endMin; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

module.exports = {
  CAFE_HOURS,
  getOpeningWindowForDate,
  isWithinOperatingHours,
  getMaxAdvanceDays,
  generateTimeSlots,
};
