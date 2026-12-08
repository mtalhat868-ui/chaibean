import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Phone,
  Mail,
  Calendar,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Sun,
  BookOpen,
  Leaf,
  Music,
  Search,
  RefreshCw,
  Share2,
  CalendarPlus,
  ShoppingBag,
} from "lucide-react";
import DatePicker from "../components/DatePicker";
import StatusTimeline from "../components/ui/StatusTimeline";
import Button from "../components/ui/Button";
import Chip from "../components/ui/Chip";
import FloatingInput from "../components/ui/FloatingInput";
import Stepper from "../components/ui/Stepper";
import SheetModal from "../components/ui/SheetModal";
import SectionHeading from "../components/ui/SectionHeading";
import { sanitizeBooking, validateBooking } from "../lib/bookingValidation";
import { apiRequest } from "../lib/apiClient";
import { useCafeConfig } from "../lib/cafeConfig";
import { usePageMeta } from "../lib/usePageMeta";
import { useOrderPolling } from "../lib/useOrderPolling";
import { getProductImage, handleImageFallback } from "../lib/imagePlaceholders";
import { CART_STORAGE_KEY } from "../lib/cartStorage";

const MIN_GUESTS = 1;
const MAX_GUESTS = 20;
const NOTE_MAX = 300;
const NOTE_INPUT_MAX = 260;

const TIME_SLOTS = [
  { time: "09:00", state: "Available" },
  { time: "12:00", state: "Available" },
  { time: "15:00", state: "Available" },
  { time: "18:00", state: "Filling fast" },
  { time: "19:30", state: "Filling fast" },
  { time: "21:00", state: "Available" },
];

const PICKUP_SLOTS = ["09:30", "12:00", "14:30", "17:00", "19:30", "21:30"];
const NOTE_CHIPS = ["Birthday", "Anniversary", "High chair", "Near a power socket", "Dietary needs"];

const ZONES = [
  { id: "Window booth", icon: Sun, hint: "Sunlit & bright" },
  { id: "Quiet corner", icon: BookOpen, hint: "Study & slow sips" },
  { id: "Garden patio", icon: Leaf, hint: "Open air" },
  { id: "Lounge area", icon: Music, hint: "Vinyl & velvet" },
];

const STEPS = [
  { id: 1, label: "Date", fields: ["date"] },
  { id: 2, label: "Time & Guests", fields: ["time", "guests"] },
  { id: 3, label: "Details", fields: ["name", "email", "phone", "note"] },
  { id: 4, label: "Confirm", fields: [] },
];

const PERKS = [
  "No reservation or cancellation fees",
  "Goes straight to the Lane 42 desk",
  "Café confirms every request",
];

const NETWORK_MESSAGE =
  "We could not reach the booking system. Please try again in a moment, or call the cafe.";

const emptyForm = (note = "") => ({
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "19:30",
  guests: 2,
  note,
  _gotcha: "",
});

function toISODate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function buildDateStrip(count = 7) {
  const now = new Date();
  return Array.from({ length: count }).map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const value = toISODate(d);
    const weekday =
      i === 0
        ? "Today"
        : i === 1
        ? "Tomorrow"
        : d.toLocaleDateString("en-GB", { weekday: "short" });
    const dayNum = d.getDate();
    const month = d.toLocaleDateString("en-GB", { month: "short" });
    return { value, weekday, dayNum, month };
  });
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!match) return "";
  const hours = Number(match[1]);
  if (hours > 23) return "";
  return `${hours % 12 || 12}:${match[2]} ${hours >= 12 ? "PM" : "AM"}`;
}

const toMinutes = (value) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

function composeNote(zone, note) {
  const parts = [];
  if (zone) parts.push(`Seating: ${zone}`);
  if (note.trim()) parts.push(note.trim());
  return parts.join(". ").slice(0, NOTE_MAX);
}

function downloadCalendarICS(booking) {
  const start = `${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00`;
  const [hh, mm] = booking.time.split(":").map(Number);
  const endH = String(Math.min(23, hh + 1)).padStart(2, "0");
  const end = `${booking.date.replace(/-/g, "")}T${endH}${String(mm).padStart(2, "0")}00`;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ChaiBean//Table Concierge//EN",
    "BEGIN:VEVENT",
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:ChaiBean Table Reservation (${booking.guests} guests)`,
    `LOCATION:Artisan Quarter, Lane 42, Lahore`,
    `DESCRIPTION:Reference: ${booking.bookingRef || "Pending"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `chaibean-${booking.bookingRef || "reservation"}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Ticket-style "Your Booking Pass" with notched edges and dashed divider.
 */
function BookingPassCard({ form, zone }) {
  const guests = Number(form.guests) || 2;
  return (
    <div className="relative overflow-hidden rounded-[24px] border border-border-soft bg-surface shadow-[var(--shadow-md)]">
      {/* Top Header */}
      <div className="bg-surface-2/80 px-6 py-5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
            Your Booking Pass
          </span>
          <span className="font-display text-xs font-semibold text-ink-muted">
            Lane 42 · Lahore
          </span>
        </div>
        <h3 className="mt-1 font-display text-2xl font-semibold text-ink">
          Table for {guests}
        </h3>
      </div>

      {/* Notched Dashed Divider */}
      <div className="relative flex items-center">
        <span className="-ml-3 h-6 w-6 rounded-full border border-border-soft bg-canvas" />
        <div className="flex-1 border-t border-dashed border-border-mid" />
        <span className="-mr-3 h-6 w-6 rounded-full border border-border-soft bg-canvas" />
      </div>

      {/* Ticket Details */}
      <div className="space-y-3 px-6 py-5 text-sm">
        <div className="flex justify-between">
          <span className="text-ink-muted">Date</span>
          <span className="font-semibold text-ink">
            {formatDate(form.date) || "Select a date"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-muted">Time</span>
          <span className="font-semibold text-ink">
            {formatTime(form.time) || "Select a time"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-muted">Seating</span>
          <span className="font-semibold text-ink">{zone || "Any sanctuary"}</span>
        </div>
        {form.name && (
          <div className="flex justify-between">
            <span className="text-ink-muted">Guest</span>
            <span className="font-semibold text-ink">{form.name}</span>
          </div>
        )}
      </div>

      {/* Decorative QR-style mark + Reassurance */}
      <div className="flex items-center justify-between border-t border-border-soft bg-surface-2/40 px-6 py-4">
        <div className="space-y-1">
          {PERKS.map((perk) => (
            <p key={perk} className="flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Check className="h-3 w-3 shrink-0 text-cardamom" />
              <span>{perk}</span>
            </p>
          ))}
        </div>
        <svg
          width="38"
          height="38"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-ink opacity-30"
        >
          <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="6" y="6" width="4" height="4" fill="currentColor" />
          <rect x="22" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="26" y="6" width="4" height="4" fill="currentColor" />
          <rect x="2" y="22" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="6" y="26" width="4" height="4" fill="currentColor" />
          <path d="M22 22h4v4h-4zM30 22h4v4h-4zM26 26h4v4h-4zM22 30h4v4h-4zM30 30h4v4h-4z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}

export default function Booking() {
  usePageMeta({
    title: "Reservations & Takeaway — ChaiBean",
    description:
      "Reserve a table, order fresh takeaway, or track your reservation and order status at ChaiBean.",
  });

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefillNote = location.state?.prefillNote || "";
  const cardRef = useRef(null);
  useCafeConfig();

  const tabParam = searchParams.get("tab");
  const activeTab =
    tabParam === "takeaway" || tabParam === "status" ? tabParam : "reserve";

  const setActiveTab = (nextTab) => {
    setSearchParams(nextTab === "reserve" ? {} : { tab: nextTab }, { replace: true });
  };

  // Booking State
  const dateStrip = useMemo(() => buildDateStrip(7), []);
  const minDate = dateStrip[0].value;
  const [form, setForm] = useState(() => ({ ...emptyForm(prefillNote), date: dateStrip[0].value }));
  const [zone, setZone] = useState("");
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [submitError, setSubmitError] = useState("");
  const [bookingFeedback, setBookingFeedback] = useState(null);
  const [moreDatesOpen, setMoreDatesOpen] = useState(false);

  // Takeaway State
  const [takeawayForm, setTakeawayForm] = useState({
    name: "",
    email: "",
    phone: "",
    pickupDate: dateStrip[0].value,
    pickupTime: "12:00",
    specialInstructions: "",
  });
  const [takeawayCart, setTakeawayCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [takeawayStatus, setTakeawayStatus] = useState("idle");
  const [takeawayError, setTakeawayError] = useState("");
  const [takeawayFeedback, setTakeawayFeedback] = useState(null);

  // Status Lookup State
  const [lookupKind, setLookupKind] = useState("booking");
  const [lookupRef, setLookupRef] = useState("");
  const [lookupContact, setLookupContact] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState(null);

  // Sync cart changes to localStorage + navbar badge
  const updateCartQty = (id, delta) => {
    setTakeawayCart((prev) => {
      const key = String(id);
      const nextQty = Math.max(0, (Number(prev[key]) || 0) + delta);
      const next = { ...prev };
      if (nextQty === 0) delete next[key];
      else next[key] = nextQty;
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("chaibean-cart-updated"));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const loadTakeawayMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError("");
    try {
      const { data } = await apiRequest("/api/menu");
      setMenuItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err) {
      setMenuError(err.message || "Could not load menu. Please try again.");
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== "takeaway" || menuItems.length > 0 || menuError) return;
    let ignore = false;
    apiRequest("/api/menu")
      .then(({ data }) => {
        if (!ignore) setMenuItems(Array.isArray(data) ? data : data?.items || []);
      })
      .catch((err) => {
        if (!ignore) setMenuError(err.message || "Could not load menu. Please try again.");
      });
    return () => {
      ignore = true;
    };
  }, [activeTab, menuItems.length, menuError]);

  const guests = Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, Number(form.guests) || MIN_GUESTS));
  const noteParts = form.note.split(",").map((p) => p.trim()).filter(Boolean);
  const isLoading = status === "loading";
  const currentStep = STEPS[step - 1];

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isSlotPast = (slot) => form.date === minDate && toMinutes(slot) <= nowMinutes;

  function setField(name, value) {
    setForm((cur) => ({ ...cur, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function toggleNoteChip(chip) {
    const has = noteParts.some((p) => p.toLowerCase() === chip.toLowerCase());
    const next = has
      ? noteParts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
      : [...noteParts, chip];
    setField("note", next.join(", ").slice(0, NOTE_INPUT_MAX));
  }

  function buildPayload() {
    return sanitizeBooking({ ...form, guests, note: composeNote(zone, form.note) });
  }

  function showStep(next, dir) {
    setDirection(dir);
    setStep(next);
    setSubmitError("");
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goNext() {
    const all = validateBooking(buildPayload());
    const cleared = Object.fromEntries(currentStep.fields.map((k) => [k, undefined]));
    const stepErrors = Object.fromEntries(
      currentStep.fields.filter((k) => all[k]).map((k) => [k, all[k]])
    );
    setErrors((prev) => ({ ...prev, ...cleared, ...stepErrors }));
    if (Object.keys(stepErrors).length) return;
    showStep(step + 1, 1);
  }

  async function submitBooking() {
    if (form._gotcha || isLoading) return;
    setSubmitError("");
    const payload = buildPayload();
    const nextErrors = validateBooking(payload);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const badStep = STEPS.find((s) => s.fields.some((k) => nextErrors[k]));
      if (badStep && badStep.id !== step) showStep(badStep.id, badStep.id < step ? -1 : 1);
      return;
    }

    setStatus("loading");
    try {
      const { data } = await apiRequest("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const bookingData = data?.booking || {};
      setBookingFeedback({
        bookingRef:
          bookingData.bookingRef ||
          (bookingData._id ? `BK-${String(bookingData._id).slice(-6).toUpperCase()}` : null),
        name: bookingData.name || payload.name,
        email: bookingData.email || payload.email || "",
        phone: payload.phone,
        date: bookingData.date || payload.date,
        time: bookingData.time || payload.time,
        guests: bookingData.guests || payload.guests,
        note: payload.note || "",
        status: bookingData.status || "pending",
        adminMessage: bookingData.adminMessage || "",
      });
      setForm({ ...emptyForm(), date: minDate });
      setZone("");
      setErrors({});
      setStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err?.name === "TypeError" ? NETWORK_MESSAGE : err.message);
    } finally {
      setStatus("idle");
    }
  }

  async function submitTakeaway(e) {
    e.preventDefault();
    setTakeawayError("");
    if (takeawayStatus === "loading") return;

    if (!takeawayForm.name.trim() || takeawayForm.name.trim().length < 2) {
      setTakeawayError("Please enter your full name (at least 2 letters).");
      return;
    }
    if (!takeawayForm.phone.trim() || takeawayForm.phone.trim().length < 7) {
      setTakeawayError("Please provide a valid contact phone number.");
      return;
    }
    if (!takeawayForm.pickupDate) {
      setTakeawayError("Please select a preferred pickup date.");
      return;
    }

    const items = Object.entries(takeawayCart)
      .filter(([, qty]) => qty > 0)
      .map(([menuItemId, quantity]) => {
        const item = menuItems.find((m) => String(m._id) === menuItemId);
        return {
          menuItemId,
          name: item?.name || "Item",
          price: item?.discountedPrice || item?.price || 0,
          quantity,
        };
      });

    if (items.length === 0) {
      setTakeawayError("Please add at least one menu item to your takeaway order.");
      return;
    }

    setTakeawayStatus("loading");
    try {
      const { data } = await apiRequest("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: takeawayForm.name.trim(),
          customerEmail: takeawayForm.email.trim(),
          customerPhone: takeawayForm.phone.trim(),
          orderType: "takeaway",
          pickupDate: takeawayForm.pickupDate,
          pickupTime: takeawayForm.pickupTime,
          notes: takeawayForm.specialInstructions.trim(),
          items,
        }),
      });
      const created = data?.order || {};
      setTakeawayFeedback({
        orderNumber: created.orderNumber,
        customerName: created.customerName || takeawayForm.name,
        customerEmail: created.customerEmail || takeawayForm.email,
        customerPhone: created.customerPhone || takeawayForm.phone,
        items: created.items || items,
        totalAmount:
          created.totalAmount || items.reduce((s, i) => s + i.price * i.quantity, 0),
        pickupDate: created.pickupDate || takeawayForm.pickupDate,
        pickupTime: created.pickupTime || takeawayForm.pickupTime,
        status: created.status || "pending",
      });
      setTakeawayCart({});
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
        window.dispatchEvent(new Event("chaibean-cart-updated"));
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setTakeawayError(err.name === "TypeError" ? NETWORK_MESSAGE : err.message);
    } finally {
      setTakeawayStatus("idle");
    }
  }

  useOrderPolling({
    enabled: Boolean(takeawayFeedback?.orderNumber),
    status: takeawayFeedback?.status,
    onPoll: async () => {
      if (!takeawayFeedback?.orderNumber) return;
      const params = new URLSearchParams({ orderNumber: takeawayFeedback.orderNumber });
      if (takeawayFeedback.customerEmail) params.set("email", takeawayFeedback.customerEmail);
      else if (takeawayFeedback.customerPhone) params.set("phone", takeawayFeedback.customerPhone);
      const { data } = await apiRequest(`/api/orders/lookup?${params.toString()}`);
      if (data?.order) {
        setTakeawayFeedback((p) => ({ ...p, status: data.order.status }));
      }
    },
    intervalMs: 10000,
  });

  async function handleLookupSubmit(e) {
    e.preventDefault();
    setLookupError("");
    setLookupResult(null);
    const ref = lookupRef.trim();
    const contact = lookupContact.trim();
    if (!ref) {
      setLookupError(
        `Enter your ${lookupKind === "booking" ? "Booking Reference (BK-...)" : "Order Number (CB-...)"}.`
      );
      return;
    }
    if (!contact) {
      setLookupError("Enter the phone or email used for verification.");
      return;
    }
    setLookupLoading(true);
    try {
      const isEmail = contact.includes("@");
      const params = new URLSearchParams(
        lookupKind === "booking" ? { ref } : { orderNumber: ref }
      );
      if (isEmail) params.set("email", contact);
      else params.set("phone", contact);
      const endpoint =
        lookupKind === "booking" ? "/api/bookings/lookup" : "/api/orders/lookup";
      const { data } = await apiRequest(`${endpoint}?${params.toString()}`);
      setLookupResult({
        kind: lookupKind,
        ...(lookupKind === "booking" ? data?.booking : data?.order),
      });
    } catch (err) {
      setLookupError(err.message || "Could not retrieve status.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleCancelLookup() {
    if (!lookupResult) return;
    setLookupLoading(true);
    try {
      const contact = lookupContact.trim();
      const isEmail = contact.includes("@");
      const endpoint =
        lookupResult.kind === "booking" ? "/api/bookings/cancel" : "/api/orders/cancel";
      const body =
        lookupResult.kind === "booking"
          ? { ref: lookupResult.bookingRef, email: isEmail ? contact : "", phone: isEmail ? "" : contact }
          : { orderNumber: lookupResult.orderNumber, email: isEmail ? contact : "", phone: isEmail ? "" : contact };
      await apiRequest(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setLookupResult((prev) => ({ ...prev, status: "cancelled" }));
    } catch (err) {
      setLookupError(err.message || "Could not cancel request.");
    } finally {
      setLookupLoading(false);
    }
  }

  const takeawayTotal = useMemo(() => {
    return Object.entries(takeawayCart).reduce((sum, [id, qty]) => {
      const item = menuItems.find((m) => String(m._id) === id);
      return sum + (Number(item?.discountedPrice || item?.price || 0) * Number(qty || 0));
    }, 0);
  }, [takeawayCart, menuItems]);

  const takeawayCount = Object.values(takeawayCart).reduce((s, q) => s + Number(q || 0), 0);

  return (
    <div className="min-h-screen w-full pb-28 pt-28 sm:pt-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Table & Takeaway Concierge"
          title="Reserve your"
          italicWord="ritual."
          subtitle="Choose a sunlit table at Lane 42, schedule a fresh takeaway pickup, or check your live status."
          align="center"
        />

        {/* Mode Switcher */}
        <div className="mx-auto mt-8 flex max-w-md rounded-full border border-border-soft bg-surface p-1.5 shadow-[var(--shadow-xs)]">
          {[
            { id: "reserve", label: "Reserve Table" },
            { id: "takeaway", label: "Takeaway" },
            { id: "status", label: "Check Status" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex-1 rounded-full py-2.5 text-xs font-semibold transition-colors ${
                  active ? "text-white dark:text-espresso-deep" : "text-ink-muted hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bookingModeTab"
                    className="absolute inset-0 rounded-full bg-brand shadow-[var(--shadow-xs)]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ================================================================= */}
        {/* TAB 1: RESERVE TABLE                                              */}
        {/* ================================================================= */}
        {activeTab === "reserve" && (
          <div className="mt-10">
            {bookingFeedback ? (
              /* Success State — Confetti-free, gentle steam + checkmark draw */
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto max-w-xl rounded-[28px] border border-border-soft bg-surface p-8 text-center shadow-[var(--shadow-lg)] sm:p-10"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cardamom/15 text-cardamom">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                    <motion.path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                </div>

                <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
                  Request Received · {bookingFeedback.bookingRef}
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-ink">
                  We&apos;re preparing your table,{" "}
                  <em className="font-normal italic text-brand">{bookingFeedback.name}.</em>
                </h2>
                <p className="mt-2 text-sm text-ink-muted">
                  {formatDate(bookingFeedback.date)} at {formatTime(bookingFeedback.time)} ·{" "}
                  {bookingFeedback.guests} guests
                </p>

                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Button
                    variant="outline"
                    leftIcon={<CalendarPlus className="h-4 w-4" />}
                    onClick={() => downloadCalendarICS(bookingFeedback)}
                  >
                    Add to Calendar
                  </Button>
                  <Button
                    variant="ghost"
                    leftIcon={<Share2 className="h-4 w-4" />}
                    onClick={() => {
                      navigator.share?.({
                        title: "ChaiBean Reservation",
                        text: `Table for ${bookingFeedback.guests} at ChaiBean on ${formatDate(
                          bookingFeedback.date
                        )} at ${formatTime(bookingFeedback.time)}. Ref: ${bookingFeedback.bookingRef}`,
                      });
                    }}
                  >
                    Share
                  </Button>
                  <Button onClick={() => setBookingFeedback(null)}>Book Another</Button>
                </div>
              </motion.div>
            ) : (
              <div ref={cardRef} className="grid gap-8 lg:grid-cols-12">
                {/* Left: Guided 4-Step Concierge */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (step < STEPS.length) goNext();
                    else submitBooking();
                  }}
                  className="rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)] sm:p-8 lg:col-span-7"
                >
                  {/* 4-Step Progress Indicator */}
                  <div className="flex items-center justify-between gap-2 border-b border-border-soft pb-5">
                    {STEPS.map((s) => {
                      const active = s.id === step;
                      const done = s.id < step;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => s.id < step && showStep(s.id, -1)}
                          className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
                            active
                              ? "text-brand"
                              : done
                              ? "text-ink cursor-pointer"
                              : "text-ink-muted/60 cursor-default"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                              active
                                ? "bg-brand text-white dark:text-espresso-deep"
                                : done
                                ? "bg-cardamom text-white"
                                : "bg-surface-2 text-ink-muted"
                            }`}
                          >
                            {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                          </span>
                          <span className="hidden sm:inline">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Step Content */}
                  <div className="mt-6 min-h-[280px]">
                    <AnimatePresence mode="wait" custom={direction}>
                      {step === 1 && (
                        <motion.div
                          key="step-1"
                          custom={direction}
                          initial={{ opacity: 0, x: direction * 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: direction * -20 }}
                          transition={{ duration: 0.28 }}
                        >
                          <h2 className="font-display text-2xl font-semibold text-ink">
                            Choose your day
                          </h2>
                          <p className="mt-1 text-sm text-ink-muted">
                            Tap a day below or open the calendar for later dates.
                          </p>

                          {/* Horizontally Scrollable Day Cards */}
                          <div className="no-scrollbar mt-5 flex gap-3 overflow-x-auto pb-2">
                            {dateStrip.map((d) => {
                              const selected = form.date === d.value;
                              return (
                                <button
                                  key={d.value}
                                  type="button"
                                  onClick={() => setField("date", d.value)}
                                  className={`flex min-w-[92px] shrink-0 flex-col items-center rounded-[20px] border p-3.5 transition-all ${
                                    selected
                                      ? "border-brand bg-brand text-white shadow-[var(--shadow-sm)] dark:text-espresso-deep"
                                      : "border-border-soft bg-surface-2/50 text-ink hover:border-brand/40"
                                  }`}
                                >
                                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                                    {d.weekday}
                                  </span>
                                  <span className="mt-1 font-display text-2xl font-semibold">
                                    {d.dayNum}
                                  </span>
                                  <span className="text-[11px] opacity-80">{d.month}</span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => setMoreDatesOpen(true)}
                            className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand hover:underline"
                          >
                            <Calendar className="h-4 w-4" />
                            <span>More dates (up to 90 days)</span>
                          </button>

                          {errors.date && (
                            <p className="mt-2 text-xs font-semibold text-danger">{errors.date}</p>
                          )}
                        </motion.div>
                      )}

                      {step === 2 && (
                        <motion.div
                          key="step-2"
                          custom={direction}
                          initial={{ opacity: 0, x: direction * 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: direction * -20 }}
                          transition={{ duration: 0.28 }}
                          className="space-y-6"
                        >
                          <div>
                            <h2 className="font-display text-2xl font-semibold text-ink">
                              Time &amp; party size
                            </h2>
                            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                              {TIME_SLOTS.map(({ time, state }) => {
                                const past = isSlotPast(time);
                                const active = form.time === time;
                                return (
                                  <button
                                    key={time}
                                    type="button"
                                    disabled={past}
                                    onClick={() => setField("time", time)}
                                    className={`flex flex-col items-start rounded-[16px] border px-3.5 py-2.5 text-left transition-all disabled:opacity-35 ${
                                      active
                                        ? "border-brand bg-brand text-white dark:text-espresso-deep"
                                        : "border-border-soft bg-surface-2/50 text-ink hover:border-brand/40"
                                    }`}
                                  >
                                    <span className="text-sm font-semibold">{formatTime(time)}</span>
                                    <span
                                      className={`text-[10px] font-medium ${
                                        active
                                          ? "opacity-85"
                                          : state === "Filling fast"
                                          ? "text-brand"
                                          : "text-ink-muted"
                                      }`}
                                    >
                                      {past ? "Passed" : state}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center justify-between rounded-[20px] border border-border-soft bg-surface-2/50 p-4">
                            <div>
                              <p className="text-sm font-semibold text-ink">Guests</p>
                              <p className="text-xs text-ink-muted">Table set for {guests}</p>
                            </div>
                            <Stepper
                              value={guests}
                              min={MIN_GUESTS}
                              max={MAX_GUESTS}
                              label="Guests"
                              onDecrement={() => setField("guests", Math.max(MIN_GUESTS, guests - 1))}
                              onIncrement={() => setField("guests", Math.min(MAX_GUESTS, guests + 1))}
                            />
                          </div>

                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">
                              Preferred Sanctuary Corner
                            </p>
                            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                              {ZONES.map(({ id, icon: Icon, hint }) => {
                                const active = zone === id;
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => setZone(active ? "" : id)}
                                    className={`flex items-center gap-2.5 rounded-[16px] border p-3 text-left transition ${
                                      active
                                        ? "border-brand bg-brand/10 text-ink"
                                        : "border-border-soft bg-surface text-ink-muted hover:border-brand/40"
                                    }`}
                                  >
                                    <Icon className="h-4 w-4 shrink-0 text-brand" />
                                    <div>
                                      <p className="text-xs font-semibold text-ink">{id}</p>
                                      <p className="text-[11px]">{hint}</p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {step === 3 && (
                        <motion.div
                          key="step-3"
                          custom={direction}
                          initial={{ opacity: 0, x: direction * 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: direction * -20 }}
                          transition={{ duration: 0.28 }}
                          className="space-y-4"
                        >
                          <h2 className="font-display text-2xl font-semibold text-ink">
                            Guest details
                          </h2>
                          <FloatingInput
                            id="booking-name"
                            label="Full Name"
                            icon={User}
                            autoComplete="name"
                            value={form.name}
                            onChange={(e) => setField("name", e.target.value)}
                            error={errors.name}
                          />
                          <FloatingInput
                            id="booking-phone"
                            label="Phone (+92 300 1234567)"
                            icon={Phone}
                            type="tel"
                            autoComplete="tel"
                            value={form.phone}
                            onChange={(e) => setField("phone", e.target.value)}
                            error={errors.phone}
                          />
                          <FloatingInput
                            id="booking-email"
                            label="Email (optional, for confirmation)"
                            icon={Mail}
                            type="email"
                            autoComplete="email"
                            value={form.email}
                            onChange={(e) => setField("email", e.target.value)}
                            error={errors.email}
                          />

                          <div>
                            <p className="mb-2 text-xs font-semibold text-ink-muted">
                              Special requests
                            </p>
                            <div className="mb-2.5 flex flex-wrap gap-1.5">
                              {NOTE_CHIPS.map((c) => (
                                <Chip
                                  key={c}
                                  active={noteParts.some((p) => p.toLowerCase() === c.toLowerCase())}
                                  onClick={() => toggleNoteChip(c)}
                                >
                                  {c}
                                </Chip>
                              ))}
                            </div>
                            <textarea
                              id="booking-note"
                              rows={2}
                              maxLength={NOTE_INPUT_MAX}
                              value={form.note}
                              onChange={(e) => setField("note", e.target.value)}
                              placeholder="Allergies, seating preference, or celebration..."
                              className="field"
                            />
                          </div>
                        </motion.div>
                      )}

                      {step === 4 && (
                        <motion.div
                          key="step-4"
                          custom={direction}
                          initial={{ opacity: 0, x: direction * 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: direction * -20 }}
                          transition={{ duration: 0.28 }}
                          className="space-y-4"
                        >
                          <h2 className="font-display text-2xl font-semibold text-ink">
                            Confirm your reservation
                          </h2>
                          <p className="text-sm text-ink-muted">
                            Review your booking pass on the right. Once submitted, our Lane 42 team confirms availability right away.
                          </p>
                          <div className="rounded-[20px] border border-border-soft bg-surface-2/60 p-4 text-sm space-y-2">
                            <p><strong className="text-ink">Guest:</strong> {form.name}</p>
                            <p><strong className="text-ink">Phone:</strong> {form.phone}</p>
                            {form.email && <p><strong className="text-ink">Email:</strong> {form.email}</p>}
                            {composeNote(zone, form.note) && (
                              <p><strong className="text-ink">Notes:</strong> {composeNote(zone, form.note)}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {submitError && (
                    <div className="mt-4 flex items-center gap-2 rounded-[14px] border border-danger/25 bg-danger/5 p-3 text-xs font-semibold text-danger">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Step Navigation */}
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-border-soft pt-5">
                    {step > 1 ? (
                      <Button
                        variant="ghost"
                        onClick={() => showStep(step - 1, -1)}
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                      >
                        Back
                      </Button>
                    ) : (
                      <span />
                    )}

                    <Button
                      type="submit"
                      isLoading={isLoading}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {step < STEPS.length ? "Continue" : "Confirm Reservation"}
                    </Button>
                  </div>
                </form>

                {/* Right: Live Ticket Pass */}
                <div className="lg:col-span-5">
                  <div className="lg:sticky lg:top-28">
                    <BookingPassCard form={form} zone={zone} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: TAKEAWAY ORDER                                             */}
        {/* ================================================================= */}
        {activeTab === "takeaway" && (
          <div className="mt-10">
            {takeawayFeedback ? (
              <div className="mx-auto max-w-xl rounded-[28px] border border-border-soft bg-surface p-8 text-center shadow-[var(--shadow-lg)]">
                <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
                  Takeaway Ticket · {takeawayFeedback.orderNumber}
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-ink">
                  On the bar for <em className="font-normal italic text-brand">{takeawayFeedback.customerName}.</em>
                </h2>
                <p className="mt-2 text-sm text-ink-muted">
                  Pickup on {formatDate(takeawayFeedback.pickupDate)} at {formatTime(takeawayFeedback.pickupTime)}
                </p>
                <div className="my-6">
                  <StatusTimeline status={takeawayFeedback.status} />
                </div>
                <Button onClick={() => setTakeawayFeedback(null)}>New Takeaway Order</Button>
              </div>
            ) : (
              <form onSubmit={submitTakeaway} className="grid gap-8 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  {/* Menu Item Picker */}
                  <div className="rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-sm)]">
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      1. Select your brews &amp; bites
                    </h2>
                    {menuLoading && <p className="mt-4 text-sm text-ink-muted">Loading menu…</p>}
                    {menuError && (
                      <div className="mt-4 flex items-center justify-between text-sm text-danger">
                        <span>{menuError}</span>
                        <button type="button" onClick={loadTakeawayMenu} className="underline">
                          Retry
                        </button>
                      </div>
                    )}
                    <div className="mt-4 space-y-3">
                      {menuItems.map((item) => {
                        const id = String(item._id);
                        const qty = Number(takeawayCart[id]) || 0;
                        const price = Number(item.discountedPrice || item.price);
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between gap-3 rounded-[16px] border border-border-soft bg-surface-2/40 p-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={getProductImage(item)}
                                alt={item.name}
                                width={48}
                                height={48}
                                className="cb-photo h-12 w-12 shrink-0 rounded-[12px] object-cover"
                                onError={(e) => handleImageFallback(e, item.category)}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                                <p className="text-xs text-brand font-semibold">Rs {price}</p>
                              </div>
                            </div>
                            <Stepper
                              size="sm"
                              value={qty}
                              label={item.name}
                              onDecrement={() => updateCartQty(id, -1)}
                              onIncrement={() => updateCartQty(id, 1)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pickup Slot & Contact */}
                  <div className="rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-sm)] space-y-5">
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      2. Pickup slot &amp; contact
                    </h2>
                    <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                      {dateStrip.slice(0, 5).map((d) => (
                        <Chip
                          key={d.value}
                          active={takeawayForm.pickupDate === d.value}
                          onClick={() =>
                            setTakeawayForm((p) => ({ ...p, pickupDate: d.value }))
                          }
                        >
                          {d.weekday} · {d.dayNum} {d.month}
                        </Chip>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PICKUP_SLOTS.map((slot) => (
                        <Chip
                          key={slot}
                          active={takeawayForm.pickupTime === slot}
                          onClick={() =>
                            setTakeawayForm((p) => ({ ...p, pickupTime: slot }))
                          }
                        >
                          {formatTime(slot)}
                        </Chip>
                      ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FloatingInput
                        label="Full Name"
                        icon={User}
                        value={takeawayForm.name}
                        onChange={(e) =>
                          setTakeawayForm((p) => ({ ...p, name: e.target.value }))
                        }
                      />
                      <FloatingInput
                        label="Phone (+92 300 1234567)"
                        icon={Phone}
                        type="tel"
                        value={takeawayForm.phone}
                        onChange={(e) =>
                          setTakeawayForm((p) => ({ ...p, phone: e.target.value }))
                        }
                      />
                    </div>
                    <FloatingInput
                      label="Email (optional)"
                      icon={Mail}
                      type="email"
                      value={takeawayForm.email}
                      onChange={(e) =>
                        setTakeawayForm((p) => ({ ...p, email: e.target.value }))
                      }
                    />
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-ink-muted">
                        <span>Special instructions</span>
                        <span>{takeawayForm.specialInstructions.length}/300</span>
                      </div>
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={takeawayForm.specialInstructions}
                        onChange={(e) =>
                          setTakeawayForm((p) => ({ ...p, specialInstructions: e.target.value }))
                        }
                        placeholder="Less sugar, extra cardamom, oat milk..."
                        className="field"
                      />
                    </div>
                  </div>
                </div>

                {/* Sticky Order Summary */}
                <div className="lg:col-span-5">
                  <div className="lg:sticky lg:top-28 rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)]">
                    <div className="flex items-center justify-between border-b border-border-soft pb-4">
                      <h3 className="font-display text-2xl font-semibold text-ink">
                        Order Summary
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                        <ShoppingBag className="h-4 w-4" />
                        {takeawayCount} items
                      </span>
                    </div>

                    <div className="mt-4 space-y-2.5 text-sm">
                      {takeawayCount === 0 ? (
                        <p className="text-ink-muted">Add items from the left to begin.</p>
                      ) : (
                        Object.entries(takeawayCart)
                          .filter(([, q]) => q > 0)
                          .map(([id, q]) => {
                            const item = menuItems.find((m) => String(m._id) === id);
                            if (!item) return null;
                            const price = Number(item.discountedPrice || item.price);
                            return (
                              <div key={id} className="flex justify-between">
                                <span className="text-ink">
                                  {q}× {item.name}
                                </span>
                                <span className="font-semibold text-ink">Rs {price * q}</span>
                              </div>
                            );
                          })
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between border-t border-border-soft pt-4">
                      <span className="text-sm font-semibold text-ink-muted">Total</span>
                      <span className="font-display text-3xl font-semibold text-brand">
                        Rs {takeawayTotal}
                      </span>
                    </div>

                    {takeawayError && (
                      <p className="mt-3 text-xs font-semibold text-danger">{takeawayError}</p>
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      isLoading={takeawayStatus === "loading"}
                      className="mt-6 w-full"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Place Takeaway Order
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: CHECK STATUS                                               */}
        {/* ================================================================= */}
        {activeTab === "status" && (
          <div className="mx-auto mt-10 max-w-xl rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)] sm:p-8">
            <div className="flex gap-2 mb-5">
              <Chip active={lookupKind === "booking"} onClick={() => setLookupKind("booking")}>
                Table Booking
              </Chip>
              <Chip active={lookupKind === "takeaway"} onClick={() => setLookupKind("takeaway")}>
                Takeaway Order
              </Chip>
            </div>
            <form onSubmit={handleLookupSubmit} className="space-y-4">
              <FloatingInput
                label={lookupKind === "booking" ? "Booking Ref (BK-...)" : "Order Number (CB-...)"}
                icon={Search}
                value={lookupRef}
                onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
              />
              <FloatingInput
                label="Phone or Email"
                value={lookupContact}
                onChange={(e) => setLookupContact(e.target.value)}
              />
              {lookupError && <p className="text-xs font-semibold text-danger">{lookupError}</p>}
              <Button type="submit" isLoading={lookupLoading} className="w-full" size="lg">
                Check Status
              </Button>
            </form>

            {lookupResult && (
              <div className="mt-6 border-t border-border-soft pt-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-semibold text-ink">
                    {lookupResult.bookingRef || lookupResult.orderNumber}
                  </span>
                  <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold capitalize text-brand">
                    {lookupResult.status}
                  </span>
                </div>
                {lookupResult.kind === "takeaway" && (
                  <div className="mt-4">
                    <StatusTimeline status={lookupResult.status} />
                  </div>
                )}
                {lookupResult.status !== "cancelled" && (
                  <button
                    type="button"
                    onClick={handleCancelLookup}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-danger hover:underline"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Cancel Request
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* More Dates Calendar Sheet */}
      <SheetModal
        open={moreDatesOpen}
        onClose={() => setMoreDatesOpen(false)}
        title="Select Reservation Date"
      >
        <h3 className="font-display text-2xl font-semibold text-ink">Pick another date</h3>
        <p className="mt-1 text-xs text-ink-muted">Bookings open up to 90 days ahead.</p>
        <div className="mt-4">
          <DatePicker
            value={form.date}
            min={minDate}
            onChange={(val) => {
              setField("date", val);
              setMoreDatesOpen(false);
            }}
          />
        </div>
      </SheetModal>
    </div>
  );
}
