/**
 * ChaiBean Café Sanctuary Configuration
 * Centralized settings for hours, location, contact, and social channels.
 */

import { useEffect, useState } from "react";
import { apiRequest } from "./apiClient";

export const CAFE_CONFIG = {
  name: import.meta.env.VITE_CAFE_NAME || "ChaiBean",
  tagline: import.meta.env.VITE_CAFE_TAGLINE || "Artisan Café & Heritage Roastery",
  phone: import.meta.env.VITE_CAFE_PHONE || "+92 300 1234567",
  email: import.meta.env.VITE_CAFE_EMAIL || "hello@chaibean.com",
  address: import.meta.env.VITE_CAFE_ADDRESS || "Block 4, Gulberg III, Lahore, Pakistan",
  openingHours: {
    weekday: "08:00 AM – 11:00 PM",
    weekend: "08:00 AM – 11:00 PM",
    sunday: "08:00 AM – 11:00 PM",
    lastBooking: "10:30 PM",
  },
  socials: {
    instagram: import.meta.env.VITE_CAFE_INSTAGRAM || "https://instagram.com/chaibeancoffee",
    pinterest: import.meta.env.VITE_CAFE_PINTEREST || "https://pinterest.com/chaibeancoffee",
    maps: import.meta.env.VITE_CAFE_MAPS || "https://maps.google.com/?q=ChaiBean+Cafe+Lahore",
  },
};

const DEFAULT_SERVER_CONFIG = {
  hours: {
    weekday: { open: "08:00", lastBooking: "22:30", close: "23:00", label: "08:00 AM – 11:00 PM", lastBookingLabel: "10:30 PM" },
    weekend: { open: "08:00", lastBooking: "22:30", close: "23:00", label: "08:00 AM – 11:00 PM", lastBookingLabel: "10:30 PM" },
    sunday: { open: "08:00", lastBooking: "22:30", close: "23:00", label: "08:00 AM – 11:00 PM", lastBookingLabel: "10:30 PM" },
  },
  maxAdvanceDays: 90,
};

let cachedConfig = null;
let inflightConfigPromise = null;

export function useCafeConfig() {
  const [config, setConfig] = useState(cachedConfig || DEFAULT_SERVER_CONFIG);

  useEffect(() => {
    if (cachedConfig) return;
    let active = true;
    if (!inflightConfigPromise) {
      inflightConfigPromise = apiRequest("/api/config")
        .then(({ data }) => {
          if (data && data.hours) {
            cachedConfig = { ...DEFAULT_SERVER_CONFIG, ...data };
          }
          return cachedConfig || DEFAULT_SERVER_CONFIG;
        })
        .catch(() => DEFAULT_SERVER_CONFIG);
    }
    inflightConfigPromise.then((res) => {
      if (active && res) setConfig(res);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
}

export default CAFE_CONFIG;
