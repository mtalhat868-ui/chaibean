import { describe, it, expect } from "vitest";
import { sanitizeBooking, validateBooking } from "../bookingValidation";

describe("bookingValidation", () => {
  const futureDate = "2099-12-25";

  it("sanitizes booking fields cleanly", () => {
    const sanitized = sanitizeBooking({
      name: "  Ayesha   Khan ",
      phone: " +92 300 1234567 ",
      date: ` ${futureDate} `,
      time: " 19:00 ",
      guests: "4",
      note: "  Window   seat ",
    });

    expect(sanitized).toEqual({
      name: "Ayesha Khan",
      phone: "+92 300 1234567",
      date: futureDate,
      time: "19:00",
      guests: 4,
      note: "Window seat",
    });
  });

  it("accepts a valid reservation payload", () => {
    const errors = validateBooking({
      name: "Bilal Ahmed",
      phone: "03001234567",
      date: futureDate,
      time: "19:30",
      guests: 2,
      note: "",
    });

    expect(errors).toEqual({});
  });

  it("rejects short names, invalid phones, and out-of-hours times", () => {
    const errors = validateBooking({
      name: "A",
      phone: "123",
      date: "2020-01-01",
      time: "03:00",
      guests: 25,
      note: "",
    });

    expect(errors.name).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.date).toBeTruthy();
    expect(errors.time).toBeTruthy();
    expect(errors.guests).toBeTruthy();
  });
});
