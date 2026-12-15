import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Phone,
  Mail,
  Users,
  Calendar,
  Clock,
  Check,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Coffee,
  ArrowRight,
  ArrowLeft,
  UtensilsCrossed,
  AlertTriangle,
  Minus,
  Plus,
  Loader2,
  StickyNote,
  Sun,
  BookOpen,
  Leaf,
  Music,
  Armchair,
  ShoppingBag,
  Search,
  RefreshCw,
} from "lucide-react";
import TimePicker from "../components/TimePicker";
import DatePicker from "../components/DatePicker";
import StatusTimeline from "../components/ui/StatusTimeline";
import { sanitizeBooking, validateBooking } from "../lib/bookingValidation";
import { apiRequest } from "../lib/apiClient";
import { useCafeConfig, CAFE_CONFIG } from "../lib/cafeConfig";
import { usePageMeta } from "../lib/usePageMeta";
import { useOrderPolling } from "../lib/useOrderPolling";

const MIN_GUESTS = 1;
const MAX_GUESTS = 20;
const NOTE_MAX = 300;
// The note input is shorter than NOTE_MAX so the "Seating: ..." prefix always fits.
const NOTE_INPUT_MAX = 260;

const QUICK_PARTY_SIZES = [2, 4, 6, 8];
const TIME_SLOTS = ["09:00", "12:00", "15:00", "18:00", "19:30", "21:00"];
const NOTE_CHIPS = ["Birthday", "Anniversary", "High chair", "Near a power socket", "Dietary needs"];

const ZONES = [
  { id: "Window booth", icon: Sun, hint: "Sunlit and bright" },
  { id: "Quiet corner", icon: BookOpen, hint: "Study and slow sips" },
  { id: "Garden patio", icon: Leaf, hint: "Open air, pet friendly" },
  { id: "Lounge area", icon: Music, hint: "Vinyl and velvet seats" },
];

const STEPS = [
  { id: 1, label: "When", icon: Calendar, title: "Pick your moment", hint: "Choose the day and the time.", fields: ["date", "time"] },
  { id: 2, label: "Table", icon: Armchair, title: "Choose your table", hint: "How many of you, and where would you like to sit?", fields: ["guests"] },
  { id: 3, label: "Details", icon: User, title: "Almost there", hint: "So the cafe can confirm your table.", fields: ["name", "email", "phone", "note"] },
];

const PERKS = [
  "No reservation or cancellation fees",
  "Your request goes straight to the cafe",
  "The cafe confirms every booking request",
];

const NETWORK_MESSAGE =
  "We could not reach the booking system. Please try again in a moment, or call the cafe.";

const emptyForm = (note = "") => ({
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "19:00",
  guests: 2,
  note,
  _gotcha: "",
});

// Local date as YYYY-MM-DD.
function toISODate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Today, tomorrow and the coming Saturday, without duplicates.
function buildDateShortcuts() {
  const now = new Date();
  const shift = (days) =>
    toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  const daysToSaturday = (6 - now.getDay() + 7) % 7 || 7;
  const list = [
    { label: "Today", value: shift(0) },
    { label: "Tomorrow", value: shift(1) },
    { label: "Saturday", value: shift(daysToSaturday) },
  ];
  return list.filter((item, index) => list.findIndex((o) => o.value === item.value) === index);
}

// "2026-11-11" -> "Wed, 11 Nov 2026". Empty string for missing or invalid dates.
function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "19:00" -> "7:00 PM". Empty string for missing or invalid times.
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

// Seating choice and free-text note are stored together in the existing `note` field.
function composeNote(zone, note) {
  const parts = [];
  if (zone) parts.push(`Seating: ${zone}`);
  if (note.trim()) parts.push(note.trim());
  return parts.join(". ").slice(0, NOTE_MAX);
}

const labelClass =
  "block text-xs font-bold uppercase tracking-wider text-ink-muted dark:text-ink-muted";
const errorClass = "mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400";
const cardClass =
  "rounded-[2rem] border border-amber-900/15 bg-white/90 shadow-[0_20px_50px_rgba(80,45,20,0.12)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-card/95 dark:shadow-[0_25px_60px_rgba(0,0,0,0.8)]";

// Small selectable pill used for dates, times, party sizes and request ideas.
function Chip({ active, onClick, disabled = false, className = "", children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`inline-flex min-h-[44px] md:min-h-0 items-center justify-center rounded-full text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${className} ${
        active
          ? "bg-amber-800 text-white shadow-md shadow-amber-900/20 dark:bg-brand dark:text-espresso-deep"
          : "border border-amber-900/20 bg-amber-50/70 text-ink-muted hover:border-amber-600 hover:bg-amber-100 dark:border-white/10 dark:bg-black/40 dark:text-ink-muted dark:hover:border-[#C8956A]/50"
      }`}
    >
      {children}
    </button>
  );
}

// Label + control + validation message.
function Field({ label, htmlFor, labelId, error, children }) {
  return (
    <div className="min-w-0">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {label}
        </label>
      ) : (
        <p id={labelId} className={labelClass}>
          {label}
        </p>
      )}
      <div className="mt-2 space-y-3">{children}</div>
      {error && <p className={errorClass}>{error}</p>}
    </div>
  );
}

// One row of the live booking pass.
function SummaryRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-ink-muted dark:text-ink-muted">
        <Icon className="h-4 w-4 text-amber-700 dark:text-brand" />
        {label}
      </span>
      <span
        className={`min-w-0 break-words text-right text-sm font-semibold ${
          value ? "text-ink dark:text-ink" : "text-stone-400 dark:text-ink-muted"
        }`}
      >
        {value || "Not chosen yet"}
      </span>
    </div>
  );
}

import { handleImageFallback } from "../lib/imagePlaceholders";

export default function Booking() {
  usePageMeta({
    title: "Reservations & Takeaway — ChaiBean",
    description: "Reserve a table, order fresh takeaway, or track your reservation and order status at ChaiBean.",
  });
  const location = useLocation();
  const prefillNote = location.state?.prefillNote || "";
  const cardRef = useRef(null);

  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(location.search);
    const t = params.get("tab");
    return t === "takeaway" || t === "status" ? t : "reserve";
  }); // "reserve" | "takeaway" | "status"

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const t = params.get("tab");
    if (t === "takeaway" || t === "status" || t === "reserve") {
      const id = setTimeout(() => setActiveTab(t), 0);
      return () => clearTimeout(id);
    }
  }, [location.search]);

  const [form, setForm] = useState(() => emptyForm(prefillNote));
  const [zone, setZone] = useState("");
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading
  const [submitError, setSubmitError] = useState("");
  const [bookingFeedback, setBookingFeedback] = useState(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [showCustomTime, setShowCustomTime] = useState(false);

  // Takeaway state
  const [takeawayForm, setTakeawayForm] = useState({
    name: "",
    email: "",
    phone: "",
    pickupDate: "",
    pickupTime: "12:00",
    specialInstructions: "",
  });
  const [takeawayCart, setTakeawayCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("chaibean-takeaway-cart") || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuError, setMenuError] = useState("");
  const { hours } = useCafeConfig();
  const [takeawayStatus, setTakeawayStatus] = useState("idle");
  const [takeawayError, setTakeawayError] = useState("");
  const [takeawayFeedback, setTakeawayFeedback] = useState(null);

  // Status Lookup state
  const [lookupKind, setLookupKind] = useState("booking"); // "booking" | "takeaway"
  const [lookupRef, setLookupRef] = useState("");
  const [lookupContact, setLookupContact] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState(null);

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
        if (!ignore) {
          setMenuItems(Array.isArray(data) ? data : data?.items || []);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setMenuError(err.message || "Could not load menu. Please try again.");
        }
      });
    return () => {
      ignore = true;
    };
  }, [activeTab, menuItems.length, menuError]);

  const dateShortcuts = buildDateShortcuts();
  const minDate = dateShortcuts[0].value;
  const guests = Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, Number(form.guests) || MIN_GUESTS));
  const noteParts = form.note.split(",").map((part) => part.trim()).filter(Boolean);
  const isLoading = status === "loading";
  const currentStep = STEPS[step - 1];

  // Slots that already passed today are disabled.
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isSlotPast = (slot) => form.date === minDate && toMinutes(slot) <= nowMinutes;

  function clearError(name) {
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    clearError(name);
  }

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    clearError(name);
  }

  function setPartySize(size) {
    setField("guests", Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, size)));
  }

  // Adds or removes a quick request (e.g. "Birthday") in the note field.
  function toggleNoteChip(chip) {
    const has = noteParts.some((part) => part.toLowerCase() === chip.toLowerCase());
    const next = has
      ? noteParts.filter((part) => part.toLowerCase() !== chip.toLowerCase())
      : [...noteParts, chip];
    setField("note", next.join(", ").slice(0, NOTE_INPUT_MAX));
  }

  function buildPayload() {
    return sanitizeBooking({ ...form, guests, note: composeNote(zone, form.note) });
  }

  function focusFirstError(nextErrors) {
    const first = ["date", "time", "guests", "name", "email", "phone", "note"].find((key) => nextErrors[key]);
    const element = first && document.getElementById(`booking-${first}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.focus?.({ preventScroll: true });
    }
  }

  function showStep(next, dir) {
    setDirection(dir);
    setStep(next);
    setSubmitError("");
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goNext() {
    const all = validateBooking(buildPayload());
    const cleared = Object.fromEntries(currentStep.fields.map((key) => [key, undefined]));
    const stepErrors = Object.fromEntries(
      currentStep.fields.filter((key) => all[key]).map((key) => [key, all[key]])
    );
    setErrors((prev) => ({ ...prev, ...cleared, ...stepErrors }));
    if (Object.keys(stepErrors).length) {
      focusFirstError(stepErrors);
      return;
    }
    showStep(step + 1, 1);
  }

  async function submitBooking() {
    if (form._gotcha) return; // silent rejection for spam bots
    if (isLoading) return; // block double clicks

    setSubmitError("");
    const payload = buildPayload();
    const nextErrors = validateBooking(payload);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      // Jump back to the first step that has a problem.
      const badStep = STEPS.find((s) => s.fields.some((key) => nextErrors[key]));
      if (badStep && badStep.id !== step) showStep(badStep.id, badStep.id < step ? -1 : 1);
      setTimeout(() => focusFirstError(nextErrors), 400);
      return;
    }

    setStatus("loading");
    try {
      const { data } = await apiRequest("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // Success is shown ONLY here, after the server really saved the booking.
      const bookingData = data?.booking || {};
      setBookingFeedback({
        bookingRef: bookingData.bookingRef || (bookingData._id ? `BK-${String(bookingData._id).slice(-6).toUpperCase()}` : null),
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
      setForm(emptyForm());
      setZone("");
      setErrors({});
      setStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // fetch() throws a TypeError when the server cannot be reached at all.
      setSubmitError(err?.name === "TypeError" ? NETWORK_MESSAGE : err.message);
    } finally {
      setStatus("idle");
    }
  }

  async function refreshBookingStatus(ref, phone, email) {
    if (!ref) return;
    try {
      const params = new URLSearchParams({ ref });
      if (email) params.set("email", email);
      else if (phone) params.set("phone", phone);
      const { data: d } = await apiRequest(`/api/bookings/lookup?${params.toString()}`);
      if (d?.booking) {
        setBookingFeedback((prev) => ({
          ...prev,
          status: d.booking.status,
          adminMessage: d.booking.adminMessage || "",
        }));
      }
    } catch {
      // ignore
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
    if (!takeawayForm.pickupTime) {
      setTakeawayError("Please select a preferred pickup time.");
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
      setTakeawayError("Please select at least one menu item for your takeaway order.");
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
        orderType: "TAKEAWAY",
        items: created.items || items,
        totalAmount: created.totalAmount || items.reduce((s, i) => s + i.price * i.quantity, 0),
        pickupDate: created.pickupDate || takeawayForm.pickupDate,
        pickupTime: created.pickupTime || takeawayForm.pickupTime,
        status: created.status || "pending",
        adminMessage: created.adminMessage || "",
      });

      setTakeawayCart({});
      try {
        localStorage.removeItem("chaibean-takeaway-cart");
      } catch {
        // ignore
      }
      setTakeawayForm({
        name: "",
        email: "",
        phone: "",
        pickupDate: "",
        pickupTime: "12:00",
        specialInstructions: "",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setTakeawayError(err.name === "TypeError" ? NETWORK_MESSAGE : err.message);
    } finally {
      setTakeawayStatus("idle");
    }
  }

  async function refreshTakeawayStatus(orderNumber, phone, email) {
    if (!orderNumber) return;
    try {
      const params = new URLSearchParams({ orderNumber });
      if (email) params.set("email", email);
      else if (phone) params.set("phone", phone);
      const { data: d } = await apiRequest(`/api/orders/lookup?${params.toString()}`);
      if (d?.order) {
        setTakeawayFeedback((prev) => ({
          ...prev,
          status: d.order.status,
          adminMessage: d.order.adminMessage || "",
        }));
      }
    } catch {
      // ignore
    }
  }

  const { lastUpdated: takeawayLastUpdated } = useOrderPolling({
    enabled: Boolean(takeawayFeedback?.orderNumber),
    status: takeawayFeedback?.status,
    onPoll: () => {
      if (!takeawayFeedback?.orderNumber) return undefined;
      return refreshTakeawayStatus(
        takeawayFeedback.orderNumber,
        takeawayFeedback.customerPhone,
        takeawayFeedback.customerEmail
      );
    },
    intervalMs: 10000,
  });

  const { lastUpdated: lookupLastUpdated } = useOrderPolling({
    enabled: Boolean(lookupResult && lookupResult.kind === "takeaway"),
    status: lookupResult?.status,
    onPoll: async () => {
      if (!lookupResult || lookupResult.kind !== "takeaway") return;
      const ref = lookupResult.orderNumber || lookupRef.trim();
      const contact = lookupContact.trim();
      if (!ref || !contact) return;
      const params = new URLSearchParams({ orderNumber: ref });
      if (contact.includes("@")) params.set("email", contact);
      else params.set("phone", contact);
      const { data } = await apiRequest(`/api/orders/lookup?${params.toString()}`);
      if (data?.order) {
        setLookupResult({ kind: "takeaway", ...data.order });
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
      setLookupError(`Please enter your ${lookupKind === "booking" ? "Booking Reference (e.g. BK-2026-123456)" : "Order Reference (e.g. CB-2026-123456)"}.`);
      return;
    }
    if (!contact) {
      setLookupError("Please enter your Phone number or Email address for verification.");
      return;
    }

    setLookupLoading(true);
    try {
      const isEmail = contact.includes("@");
      if (lookupKind === "booking") {
        const params = new URLSearchParams({ ref });
        if (isEmail) params.set("email", contact);
        else params.set("phone", contact);
        const { data } = await apiRequest(`/api/bookings/lookup?${params.toString()}`);
        setLookupResult({ kind: "booking", ...(data?.booking || {}) });
      } else {
        const params = new URLSearchParams({ orderNumber: ref });
        if (isEmail) params.set("email", contact);
        else params.set("phone", contact);
        const { data } = await apiRequest(`/api/orders/lookup?${params.toString()}`);
        setLookupResult({ kind: "takeaway", ...(data?.order || {}) });
      }
    } catch (err) {
      setLookupError(err.message || "Could not retrieve status.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleCancelLookup() {
    if (!lookupResult) return;
    setLookupLoading(true);
    setLookupError("");
    try {
      const contact = lookupContact.trim();
      const isEmail = contact.includes("@");
      if (lookupResult.kind === "booking") {
        const { data } = await apiRequest("/api/bookings/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ref: lookupResult.bookingRef,
            email: isEmail ? contact : "",
            phone: isEmail ? "" : contact,
          }),
        });
        setLookupResult({ kind: "booking", ...lookupResult, ...(data?.booking || {}), status: "cancelled" });
      } else {
        const { data } = await apiRequest("/api/orders/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: lookupResult.orderNumber,
            email: isEmail ? contact : "",
            phone: isEmail ? "" : contact,
          }),
        });
        setLookupResult({ kind: "takeaway", ...lookupResult, ...(data?.order || {}), status: "cancelled" });
      }
    } catch (err) {
      setLookupError(err.message || "Could not cancel request.");
    } finally {
      setLookupLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (step < STEPS.length) goNext();
    else submitBooking();
  }

  const stepVariants = {
    enter: (dir) => ({ opacity: 0, x: dir * 28 }),
    center: { opacity: 1, x: 0 },
    exit: (dir) => ({ opacity: 0, x: dir * -28 }),
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden transition-colors duration-300">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src={`${import.meta.env.BASE_URL}booking-bg.jpg`}
          alt="ChaiBean Artisan Café Table Sanctuary"
          width={1600}
          height={900}
          loading="lazy"
          decoding="async"
          onError={(e) => handleImageFallback(e, "sanctuary")}
          className="h-full w-full scale-105 object-cover object-center brightness-92 contrast-102 transition-all duration-500 dark:brightness-70 dark:contrast-105 dark:saturate-85"
        />
        <div className="absolute inset-0 bg-linear-to-b from-[#FAF7F2]/88 via-[#F6F0E6]/82 to-[#EFE7DA]/92 backdrop-blur-[1.5px] transition-colors duration-500 dark:from-[#0E0603]/92 dark:via-[#160A05]/88 dark:to-[#0C0502]/96" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-20 pt-28 sm:px-6 sm:pt-32 lg:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-amber-100/90 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.22em] text-amber-900 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-card-elevated dark:text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Table Concierge</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold leading-[1.15] tracking-tight text-stone-900 sm:text-4xl lg:text-[2.75rem] dark:text-ink">
            Start With Coffee, <br className="hidden sm:block" />
            <span className="font-normal italic text-amber-800 dark:text-brand">
              Stay For The Conversation
            </span>
          </h1>
          <p className="mt-2.5 text-sm font-medium leading-relaxed text-stone-800 sm:text-base dark:text-[#d6ccc2]">
            Three quick steps and your table is requested.
          </p>
        </motion.div>

        {/* Navigation Selector: Reserve a Table / Order Takeaway / Check Status */}
        <div className="mx-auto mt-8 grid w-full max-w-md grid-cols-3 gap-1 rounded-full border border-amber-900/20 bg-white/90 md:bg-white/80 p-1 sm:p-1.5 shadow-md backdrop-blur-xl dark:border-white/10 dark:bg-card/90 md:dark:bg-card/80">
          <button
            type="button"
            onClick={() => { setActiveTab("reserve"); setSubmitError(""); }}
            className={`min-h-[44px] flex items-center justify-center whitespace-nowrap rounded-full py-2 px-2 sm:py-2.5 sm:px-4 text-[13px] md:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-wider transition-all duration-200 ${
              activeTab === "reserve"
                ? "bg-amber-800 text-white shadow-md dark:bg-brand dark:text-espresso-deep"
                : "text-stone-700 hover:text-ink dark:text-ink/85 dark:hover:text-ink"
            }`}
          >
            Reserve Table
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("takeaway"); setTakeawayError(""); }}
            className={`min-h-[44px] flex items-center justify-center whitespace-nowrap rounded-full py-2 px-2 sm:py-2.5 sm:px-4 text-[13px] md:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-wider transition-all duration-200 ${
              activeTab === "takeaway"
                ? "bg-amber-800 text-white shadow-md dark:bg-brand dark:text-espresso-deep"
                : "text-stone-700 hover:text-ink dark:text-ink/85 dark:hover:text-ink"
            }`}
          >
            Takeaway
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("status"); setLookupError(""); }}
            className={`min-h-[44px] flex items-center justify-center whitespace-nowrap rounded-full py-2 px-2 sm:py-2.5 sm:px-4 text-[13px] md:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-wider transition-all duration-200 ${
              activeTab === "status"
                ? "bg-amber-800 text-white shadow-md dark:bg-brand dark:text-espresso-deep"
                : "text-stone-700 hover:text-ink dark:text-ink/85 dark:hover:text-ink"
            }`}
          >
            Check Status
          </button>
        </div>

        {activeTab === "reserve" && (
        <AnimatePresence mode="wait">
          {bookingFeedback ? (
            /* ---------- Confirmation pass ---------- */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              className={`${cardClass} mx-auto mt-12 max-w-xl overflow-hidden`}
            >
              <div className="bg-linear-to-br from-[#3a1d0f] to-[#170a05] px-6 py-8 text-center text-white">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                    bookingFeedback.status === "confirmed"
                      ? "bg-emerald-400/20 text-emerald-300"
                      : bookingFeedback.status === "rejected"
                      ? "bg-rose-400/20 text-rose-300"
                      : "bg-amber-400/20 text-amber-300"
                  }`}
                >
                  {bookingFeedback.status === "confirmed" ? (
                    <CheckCircle2 className="h-8 w-8" />
                  ) : bookingFeedback.status === "rejected" ? (
                    <AlertTriangle className="h-8 w-8" />
                  ) : (
                    <Clock className="h-8 w-8" />
                  )}
                </motion.div>
                <h2 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                  Thank you, {bookingFeedback.name}!
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-white/85 leading-relaxed">
                  {bookingFeedback.status === "confirmed"
                    ? "Great news! Your table reservation has been CONFIRMED. Thank you for choosing us. We look forward to welcoming you!"
                    : bookingFeedback.status === "rejected"
                    ? "Unfortunately, your table reservation has been REJECTED. We apologize for the inconvenience. Please contact us or try booking another available time."
                    : "Your table reservation has been submitted successfully. Your booking is currently PENDING. We will notify you once the admin confirms your reservation."}
                </p>
              </div>

              <div className="px-6 py-6 sm:px-8">
                {bookingFeedback.bookingRef && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-amber-900/25 pb-4 dark:border-white/15">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-brand">
                      Booking reference
                    </span>
                    <span className="rounded-full border border-amber-700/30 bg-amber-200/70 px-3.5 py-1 font-mono text-sm font-bold text-ink dark:border-white/10 dark:bg-white/10 dark:text-ink">
                      {bookingFeedback.bookingRef}
                    </span>
                  </div>
                )}
                <dl className="mt-4 space-y-2.5 text-sm text-ink-muted dark:text-ink-muted">
                  <div className="flex justify-between gap-4">
                    <dt>Date</dt>
                    <dd className="text-right font-semibold text-ink dark:text-ink">
                      {formatDate(bookingFeedback.date) || bookingFeedback.date}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Time</dt>
                    <dd className="font-semibold text-ink dark:text-ink">
                      {formatTime(bookingFeedback.time) || bookingFeedback.time}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Party size</dt>
                    <dd className="font-semibold text-ink dark:text-ink">
                      {bookingFeedback.guests}{" "}
                      {Number(bookingFeedback.guests) === 1 ? "guest" : "guests"}
                    </dd>
                  </div>
                  {bookingFeedback.note && (
                    <div className="flex justify-between gap-4">
                      <dt>Request</dt>
                      <dd className="min-w-0 break-words text-right font-semibold text-ink dark:text-ink">
                        {bookingFeedback.note}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between items-center gap-4 pt-1">
                    <dt>Current Status</dt>
                    <dd>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                          bookingFeedback.status === "confirmed"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                            : bookingFeedback.status === "rejected"
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            bookingFeedback.status === "confirmed"
                              ? "bg-emerald-500"
                              : bookingFeedback.status === "rejected"
                              ? "bg-rose-500"
                              : "bg-amber-500 animate-pulse"
                          }`}
                        />
                        {bookingFeedback.status}
                      </span>
                    </dd>
                  </div>
                </dl>

                {bookingFeedback.adminMessage && (
                  <div className="mt-5 rounded-2xl border border-amber-900/15 bg-amber-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-brand">
                      Message from ChaiBean Desk
                    </span>
                    <p className="mt-1 text-xs text-ink dark:text-ink leading-relaxed">
                      {bookingFeedback.adminMessage}
                    </p>
                  </div>
                )}

                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      refreshBookingStatus(
                        bookingFeedback.bookingRef,
                        bookingFeedback.phone,
                        bookingFeedback.email
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-50/80 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-ink transition hover:bg-amber-100 dark:border-white/20 dark:bg-white/5 dark:text-ink"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Refresh Status</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFeedback(null)}
                    className="rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:scale-105 dark:from-[#C8956A] dark:to-[#A9774C] dark:text-espresso-deep"
                  >
                    Book another table
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6"
            >
              {/* ---------- Wizard card ---------- */}
              <div
                ref={cardRef}
                className={`${cardClass} min-w-0 scroll-mt-28 p-5 sm:p-7 lg:col-span-7`}
              >
                {/* Progress */}
                <div className="flex items-center justify-between gap-2 mb-2 md:hidden">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-amber-800 dark:text-brand">
                    Step {step} of {STEPS.length}
                  </span>
                  {(form.date || form.time) && (
                    <span className="text-xs font-semibold text-ink-muted truncate">
                      {form.date ? formatDate(form.date) : "Pick a date"}
                      {form.time ? ` · ${formatTime(form.time)}` : ""}
                    </span>
                  )}
                </div>
                <ol className="flex items-center" aria-label="Booking progress">
                  {STEPS.map((s, index) => {
                    const done = step > s.id;
                    const current = step === s.id;
                    const Icon = s.icon;
                    return (
                      <li key={s.id} className="flex flex-1 items-center last:flex-none">
                        <button
                          type="button"
                          disabled={!done}
                          onClick={() => showStep(s.id, -1)}
                          aria-current={current ? "step" : undefined}
                          className="group flex flex-col sm:flex-row items-center gap-1 sm:gap-2.5 disabled:cursor-default"
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                              done
                                ? "border-amber-800 bg-amber-800 text-white dark:border-brand dark:bg-brand dark:text-espresso-deep"
                                : current
                                  ? "border-amber-800 bg-amber-100 text-amber-900 shadow-md shadow-amber-900/15 dark:border-brand dark:bg-card-elevated dark:text-brand"
                                  : "border-amber-900/20 bg-transparent text-stone-500 dark:border-white/15 dark:text-ink-muted"
                            }`}
                          >
                            {done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                          </span>
                          <span
                            className={`text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] sm:tracking-wider ${
                              current || done
                                ? "text-ink dark:text-ink"
                                : "text-stone-500 dark:text-ink-muted"
                            }`}
                          >
                            {s.label}
                          </span>
                        </button>
                        {index < STEPS.length - 1 && (
                          <span
                            className={`mx-2 sm:mx-3 h-0.5 flex-1 rounded-full transition-colors ${
                              done
                                ? "bg-amber-800 dark:bg-brand"
                                : "bg-amber-900/15 dark:bg-white/10"
                            }`}
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>

                <form onSubmit={handleSubmit} noValidate className="mt-8">
                  {/* Honeypot */}
                  <input
                    type="text"
                    name="_gotcha"
                    value={form._gotcha}
                    onChange={handleFormChange}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />

                  {/* Server / network error box */}
                  <AnimatePresence>
                    {submitError && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        role="alert"
                        className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-400/40 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                        <p>{submitError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="mb-6">
                    <h2 className="font-display text-2xl font-bold text-ink dark:text-ink">
                      {currentStep.title}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted dark:text-ink-muted">
                      {currentStep.hint}
                    </p>
                  </div>

                  <AnimatePresence mode="wait" custom={direction} initial={false}>
                    <motion.div
                      key={step}
                      custom={direction}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.22, ease: "easeOut" }}
                      className="space-y-6"
                    >
                      {/* Step 1: date and time */}
                      {step === 1 && (
                        <div className="grid gap-6 sm:grid-cols-2">
                          <Field label="Date of visit *" htmlFor="booking-date" error={errors.date}>
                            <div className="flex flex-wrap gap-2">
                              {dateShortcuts.map((item) => (
                                <Chip
                                  key={item.value}
                                  active={form.date === item.value}
                                  onClick={() => {
                                    setField("date", item.value);
                                    setShowCustomDate(false);
                                  }}
                                  className="px-3.5 py-2"
                                >
                                  {item.label}
                                </Chip>
                              ))}
                              <Chip
                                active={showCustomDate || (Boolean(form.date) && !dateShortcuts.some((d) => d.value === form.date))}
                                onClick={() => setShowCustomDate((prev) => !prev)}
                                className="px-3.5 py-2 md:hidden"
                              >
                                Pick another date
                              </Chip>
                            </div>
                            <div className={showCustomDate || (Boolean(form.date) && !dateShortcuts.some((d) => d.value === form.date)) ? "block" : "hidden md:block"}>
                              <DatePicker
                                id="booking-date"
                                value={form.date}
                                onChange={handleFormChange}
                                min={minDate}
                                error={errors.date}
                              />
                            </div>
                          </Field>

                          <Field label="Reservation time *" htmlFor="booking-time" error={errors.time}>
                            <div className="flex flex-wrap gap-2">
                              {TIME_SLOTS.map((slot) => (
                                <Chip
                                  key={slot}
                                  active={form.time === slot}
                                  disabled={isSlotPast(slot)}
                                  onClick={() => {
                                    setField("time", slot);
                                    setShowCustomTime(false);
                                  }}
                                  className="px-3.5 py-2"
                                >
                                  {formatTime(slot)}
                                </Chip>
                              ))}
                              <Chip
                                active={showCustomTime || (Boolean(form.time) && !TIME_SLOTS.includes(form.time))}
                                onClick={() => setShowCustomTime((prev) => !prev)}
                                className="px-3.5 py-2 md:hidden"
                              >
                                More times
                              </Chip>
                            </div>
                            <div className={showCustomTime || (Boolean(form.time) && !TIME_SLOTS.includes(form.time)) ? "block" : "hidden md:block"}>
                              <TimePicker
                                id="booking-time"
                                value={form.time}
                                onChange={handleFormChange}
                                error={errors.time}
                              />
                            </div>
                          </Field>

                          {(form.date || form.time) && (
                            <div className="sm:col-span-2 rounded-2xl border border-amber-900/15 bg-amber-50/80 px-4 py-2.5 text-sm font-semibold text-ink dark:border-white/10 dark:bg-white/5">
                              Selected:{" "}
                              <span className="text-amber-800 dark:text-brand">
                                {form.date ? formatDate(form.date) : "Select a date"} · {form.time ? formatTime(form.time) : "Select a time"}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Step 2: guests and seating */}
                      {step === 2 && (
                        <>
                          <Field
                            label="Party size *"
                            labelId="booking-guests-label"
                            error={errors.guests}
                          >
                            <div
                              id="booking-guests"
                              tabIndex={-1}
                              role="group"
                              aria-labelledby="booking-guests-label"
                              className="flex flex-wrap items-center gap-4 outline-none"
                            >
                              <div className="inline-flex items-center rounded-2xl border border-amber-900/20 bg-amber-50/70 p-1 dark:border-white/10 dark:bg-black/40">
                                <button
                                  type="button"
                                  onClick={() => setPartySize(guests - 1)}
                                  disabled={guests <= MIN_GUESTS}
                                  aria-label="Decrease number of guests"
                                  className="flex h-11 w-11 items-center justify-center rounded-xl text-amber-900 transition hover:bg-amber-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:text-brand dark:hover:bg-white/10"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <output
                                  aria-live="polite"
                                  className="w-20 text-center text-xl font-bold leading-none text-ink dark:text-ink"
                                >
                                  {guests}
                                  <span className="mt-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted dark:text-ink-muted">
                                    {guests === 1 ? "guest" : "guests"}
                                  </span>
                                </output>
                                <button
                                  type="button"
                                  onClick={() => setPartySize(guests + 1)}
                                  disabled={guests >= MAX_GUESTS}
                                  aria-label="Increase number of guests"
                                  className="flex h-11 w-11 items-center justify-center rounded-xl text-amber-900 transition hover:bg-amber-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:text-brand dark:hover:bg-white/10"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                {QUICK_PARTY_SIZES.map((size) => (
                                  <Chip
                                    key={size}
                                    active={guests === size}
                                    onClick={() => setPartySize(size)}
                                    className="flex h-11 w-11 items-center justify-center"
                                  >
                                    {size}
                                  </Chip>
                                ))}
                              </div>
                            </div>
                          </Field>

                          <div>
                            <p id="booking-zone-label" className={labelClass}>
                              Where would you like to sit? (optional)
                            </p>
                            <div
                              role="radiogroup"
                              aria-labelledby="booking-zone-label"
                              className="mt-3 grid gap-3 sm:grid-cols-2"
                            >
                              {ZONES.map((item) => {
                                const Icon = item.icon;
                                const selected = zone === item.id;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setZone(selected ? "" : item.id)}
                                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                                      selected
                                        ? "border-amber-800 bg-amber-100/80 shadow-md shadow-amber-900/10 dark:border-brand dark:bg-card-elevated"
                                        : "border-amber-900/15 bg-amber-50/50 hover:border-amber-600 dark:border-white/10 dark:bg-black/30 dark:hover:border-[#C8956A]/50"
                                    }`}
                                  >
                                    <span
                                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                        selected
                                          ? "bg-amber-800 text-white dark:bg-brand dark:text-espresso-deep"
                                          : "bg-amber-200/70 text-amber-900 dark:bg-white/10 dark:text-brand"
                                      }`}
                                    >
                                      <Icon className="h-5 w-5" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block text-sm font-bold text-ink dark:text-ink">
                                        {item.id}
                                      </span>
                                      <span className="block text-xs text-ink-muted dark:text-ink-muted">
                                        {item.hint}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-2 text-xs text-ink-muted dark:text-ink-muted">
                              A seating wish is a request, not a guarantee. The cafe does its best.
                            </p>
                          </div>
                        </>
                      )}

                      {/* Step 3: contact details and notes */}
                      {step === 3 && (
                        <>
                          <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="Full name *" htmlFor="booking-name" error={errors.name}>
                              <div className="relative flex items-center">
                                <User className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                                <input
                                  id="booking-name"
                                  name="name"
                                  type="text"
                                  required
                                  maxLength={80}
                                  autoComplete="name"
                                  value={form.name}
                                  onChange={handleFormChange}
                                  aria-invalid={Boolean(errors.name)}
                                  placeholder="e.g. Ahmed Khan"
                                  className="field-icon-input"
                                />
                              </div>
                            </Field>
                            <Field label="Phone number *" htmlFor="booking-phone" error={errors.phone}>
                              <div className="relative flex items-center">
                                <Phone className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                                <input
                                  id="booking-phone"
                                  name="phone"
                                  type="tel"
                                  inputMode="tel"
                                  required
                                  maxLength={20}
                                  autoComplete="tel"
                                  value={form.phone}
                                  onChange={handleFormChange}
                                  aria-invalid={Boolean(errors.phone)}
                                  placeholder={CAFE_CONFIG.phone}
                                  className="field-icon-input"
                                />
                              </div>
                            </Field>
                          </div>

                          <Field label="Email address (optional, for booking confirmation)" htmlFor="booking-email" error={errors.email}>
                            <div className="relative flex items-center">
                              <Mail className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                              <input
                                id="booking-email"
                                name="email"
                                type="email"
                                inputMode="email"
                                maxLength={120}
                                autoComplete="email"
                                value={form.email || ""}
                                onChange={handleFormChange}
                                aria-invalid={Boolean(errors.email)}
                                placeholder="e.g. ahmed@example.com"
                                className="field-icon-input"
                              />
                            </div>
                          </Field>

                          <Field
                            label="Special requests (optional)"
                            htmlFor="booking-note"
                            error={errors.note}
                          >
                            <div className="flex flex-wrap gap-2">
                              {NOTE_CHIPS.map((chip) => (
                                <Chip
                                  key={chip}
                                  active={noteParts.some(
                                    (part) => part.toLowerCase() === chip.toLowerCase()
                                  )}
                                  onClick={() => toggleNoteChip(chip)}
                                  className="px-3.5 py-1.5"
                                >
                                  {chip}
                                </Chip>
                              ))}
                            </div>
                            <div className="relative flex items-center">
                              <StickyNote className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                              <input
                                id="booking-note"
                                name="note"
                                type="text"
                                maxLength={NOTE_INPUT_MAX}
                                value={form.note}
                                onChange={handleFormChange}
                                aria-invalid={Boolean(errors.note)}
                                placeholder="e.g. Birthday cake at the table..."
                                className="field-icon-input"
                              />
                            </div>
                            <p className="text-right text-xs text-ink-muted dark:text-ink-muted">
                              {form.note.length}/{NOTE_INPUT_MAX}
                            </p>
                          </Field>
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>
                  {/* Navigation */}
                  <div className="sticky bottom-0 z-20 -mx-5 mt-8 flex flex-col-reverse items-stretch gap-3 border-t border-amber-900/10 bg-white/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-t-0 sm:bg-transparent sm:px-0 sm:pt-0 sm:pb-0 sm:backdrop-blur-none md:static dark:border-white/10 dark:bg-card/95 sm:dark:bg-transparent">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={() => showStep(step - 1, -1)}
                        disabled={isLoading}
                        className="inline-flex min-h-[48px] sm:min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-amber-900/20 bg-amber-50/70 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-ink transition hover:bg-amber-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-ink dark:hover:bg-white/10"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </button>
                    ) : (
                      <span className="hidden text-xs text-ink-muted sm:block dark:text-ink-muted">
                        Step 1 of {STEPS.length}
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      aria-busy={isLoading}
                      className="group inline-flex min-h-[48px] sm:min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-700 via-amber-800 to-amber-900 px-8 py-3.5 text-sm sm:text-sm font-bold uppercase tracking-widest text-white shadow-xl shadow-amber-950/20 transition-all duration-200 hover:scale-[1.02] hover:shadow-2xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 dark:from-[#C8956A] dark:via-[#B9855A] dark:to-[#A9774C] dark:text-espresso-deep"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Sending your request...</span>
                        </>
                      ) : step < STEPS.length ? (
                        <>
                          <span>Continue</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </>
                      ) : (
                        <>
                          <span>Request a table</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-5 flex items-center justify-center gap-2 text-xs text-ink-muted dark:text-ink-muted">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700 dark:text-brand" />
                    <span>The cafe confirms every booking request.</span>
                  </p>
                </form>
              </div>

              {/* ---------- Live booking pass ---------- */}
              <aside className="min-w-0 lg:sticky lg:top-28 lg:col-span-5">
                <div className={`${cardClass} overflow-hidden`}>
                  <div className="relative h-40 w-full bg-linear-to-br from-[#2b140b] to-[#140804] sm:h-48">
                    {!photoFailed && (
                      <img
                        src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80"
                        alt="A sunlit corner table at ChaiBean Cafe"
                        width={900}
                        height={500}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setPhotoFailed(true)}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur-md">
                        <Coffee className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-display text-lg font-bold leading-tight text-white">
                          ChaiBean Cafe
                        </p>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                          Artisan roastery &amp; chai
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 sm:p-7">
                    <h2 className="font-display text-xl font-bold text-ink dark:text-ink">
                      Your booking pass
                    </h2>
                    <div className="mt-2 divide-y divide-dashed divide-amber-900/20 dark:divide-white/10">
                      <SummaryRow icon={Calendar} label="Date" value={formatDate(form.date)} />
                      <SummaryRow icon={Clock} label="Time" value={formatTime(form.time)} />
                      <SummaryRow
                        icon={Users}
                        label="Guests"
                        value={`${guests} ${guests === 1 ? "guest" : "guests"}`}
                      />
                      {zone && <SummaryRow icon={Armchair} label="Seating" value={zone} />}
                      <SummaryRow icon={User} label="Name" value={form.name.trim()} />
                      {form.note.trim() && (
                        <SummaryRow icon={UtensilsCrossed} label="Request" value={form.note.trim()} />
                      )}
                    </div>

                    <ul className="mt-5 space-y-3 border-t border-amber-900/10 pt-5 text-xs text-ink-muted dark:border-white/[0.07] dark:text-ink-muted">
                      {PERKS.map((text) => (
                        <li key={text} className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-amber-900 dark:bg-white/10 dark:text-brand">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                          <span>{text}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/10 pt-4 text-xs text-ink-muted dark:border-white/[0.07] dark:text-ink-muted">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                        Last booking {hours?.weekday?.lastBookingLabel || "10:30 PM"}
                      </span>
                      <a
                        href="tel:+923001234567"
                        className="flex items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-brand"
                      >
                        <Phone className="h-3 w-3" /> Call cafe
                      </a>
                    </div>
                  </div>
                </div>
              </aside>
            </motion.div>
          )}
        </AnimatePresence>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: TAKEAWAY ORDERING SYSTEM (Phase 4)                                */}
        {/* ========================================================================= */}
        {activeTab === "takeaway" && (
          <AnimatePresence mode="wait">
            {takeawayFeedback ? (
              <motion.div
                key="takeaway-success"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35 }}
                className={`${cardClass} mx-auto mt-12 max-w-xl overflow-hidden`}
              >
                <div className="bg-linear-to-br from-[#3a1d0f] to-[#170a05] px-6 py-8 text-center text-white">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
                    className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                      takeawayFeedback.status === "confirmed"
                        ? "bg-emerald-400/20 text-emerald-300"
                        : takeawayFeedback.status === "rejected"
                        ? "bg-rose-400/20 text-rose-300"
                        : "bg-amber-400/20 text-amber-300"
                    }`}
                  >
                    {takeawayFeedback.status === "confirmed" ? (
                      <CheckCircle2 className="h-8 w-8" />
                    ) : takeawayFeedback.status === "rejected" ? (
                      <AlertTriangle className="h-8 w-8" />
                    ) : (
                      <ShoppingBag className="h-8 w-8" />
                    )}
                  </motion.div>
                  <h2 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                    Order Submitted, {takeawayFeedback.customerName}!
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-white/85 leading-relaxed">
                    {takeawayFeedback.status === "confirmed"
                      ? "Great news! Your takeaway order has been CONFIRMED. Thank you for choosing us. We look forward to welcoming you!"
                      : takeawayFeedback.status === "rejected"
                      ? "Unfortunately, your takeaway order has been REJECTED. We apologize for the inconvenience. Please contact us or try booking another available time."
                      : "Your takeaway order has been submitted successfully and is currently PENDING. We will notify you once your order is confirmed."}
                  </p>
                </div>

                <div className="px-6 py-6 sm:px-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-amber-900/25 pb-4 dark:border-white/15">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-brand">
                        Order Reference
                      </span>
                      <p className="text-xs text-ink-muted dark:text-ink-muted uppercase font-bold">
                        Type: {takeawayFeedback.orderType || "TAKEAWAY"}
                      </p>
                    </div>
                    <span className="rounded-full border border-amber-700/30 bg-amber-200/70 px-3.5 py-1 font-mono text-sm font-bold text-ink dark:border-white/10 dark:bg-white/10 dark:text-ink">
                      {takeawayFeedback.orderNumber}
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-sm text-ink-muted dark:text-ink-muted">
                    <div className="flex justify-between gap-4">
                      <dt>Pickup Date</dt>
                      <dd className="font-semibold text-ink dark:text-ink">
                        {formatDate(takeawayFeedback.pickupDate) || takeawayFeedback.pickupDate}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Pickup Time</dt>
                      <dd className="font-semibold text-ink dark:text-ink">
                        {formatTime(takeawayFeedback.pickupTime) || takeawayFeedback.pickupTime}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Customer Phone</dt>
                      <dd className="font-semibold text-ink dark:text-ink">
                        {takeawayFeedback.customerPhone}
                      </dd>
                    </div>
                    <div className="flex justify-between items-center gap-4 pt-1">
                      <dt>Current Status</dt>
                      <dd>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                            takeawayFeedback.status === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                              : takeawayFeedback.status === "rejected"
                              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              takeawayFeedback.status === "confirmed"
                                ? "bg-emerald-500"
                                : takeawayFeedback.status === "rejected"
                                ? "bg-rose-500"
                                : "bg-amber-500 animate-pulse"
                            }`}
                          />
                          {takeawayFeedback.status}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    <StatusTimeline status={takeawayFeedback.status || "pending"} mode="order" />
                    {takeawayLastUpdated && (
                      <p className="mt-2 text-right text-xs text-ink-muted">
                        Last updated: {takeawayLastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </p>
                    )}
                  </div>

                  {/* Ordered Items Summary */}
                  <div className="mt-5 rounded-2xl border border-amber-900/15 bg-amber-50/60 p-4 dark:border-white/10 dark:bg-white/5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-brand mb-2">
                      Ordered Items
                    </span>
                    <div className="divide-y divide-amber-900/10 dark:divide-white/10 text-xs">
                      {(takeawayFeedback.items || []).map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 py-1.5">
                          <span className="min-w-0">
                            {it.name} <strong className="text-ink dark:text-ink">× {it.quantity}</strong>
                          </span>
                          <span className="font-semibold text-ink dark:text-ink">
                            Rs {it.price * it.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 pt-2 border-t border-amber-900/20 dark:border-white/10 flex justify-between font-bold text-sm text-ink dark:text-ink">
                      <span>Total Amount</span>
                      <span className="text-amber-800 dark:text-brand">
                        Rs {takeawayFeedback.totalAmount}
                      </span>
                    </div>
                  </div>

                  {takeawayFeedback.adminMessage && (
                    <div className="mt-5 rounded-2xl border border-amber-900/15 bg-amber-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                      <span className="block text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-brand">
                        Message from ChaiBean Counter
                      </span>
                      <p className="mt-1 text-xs text-ink dark:text-ink leading-relaxed">
                        {takeawayFeedback.adminMessage}
                      </p>
                    </div>
                  )}

                  <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        refreshTakeawayStatus(
                          takeawayFeedback.orderNumber,
                          takeawayFeedback.customerPhone,
                          takeawayFeedback.customerEmail
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-50/80 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-ink transition hover:bg-amber-100 dark:border-white/20 dark:bg-white/5 dark:text-ink"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Refresh Status</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTakeawayFeedback(null)}
                      className="rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:scale-105 dark:from-[#C8956A] dark:to-[#A9774C] dark:text-espresso-deep"
                    >
                      Order More Takeaway
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="takeaway-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45 }}
                className="mt-12 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
              >
                {/* Takeaway Order Builder Form */}
                <div className={`${cardClass} min-w-0 p-6 sm:p-9 lg:col-span-7`}>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink dark:text-ink">
                      Order Takeaway
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted dark:text-ink-muted">
                      Pick your artisanal brews and savory treats, select a pickup slot, and collect fresh at the counter.
                    </p>
                  </div>

                  {takeawayError && (
                    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-400/40 dark:bg-rose-950/40 dark:text-rose-200">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                      <p>{takeawayError}</p>
                    </div>
                  )}

                  <form onSubmit={submitTakeaway} className="mt-4 sm:mt-6 space-y-4 sm:space-y-6">
                    {/* Customer Details */}
                    <div className="space-y-3 sm:space-y-4">
                      <p className={labelClass}>1. Your Contact Information</p>
                      <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2">
                        <Field label="Full Name *" htmlFor="takeaway-name">
                          <div className="relative flex items-center">
                            <User className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                            <input
                              id="takeaway-name"
                              type="text"
                              autoComplete="name"
                              required
                              value={takeawayForm.name}
                              onChange={(e) =>
                                setTakeawayForm((p) => ({ ...p, name: e.target.value }))
                              }
                              placeholder="e.g. Fatima Ali"
                              className="field-icon-input"
                            />
                          </div>
                        </Field>

                        <Field label="Phone Number *" htmlFor="takeaway-phone">
                          <div className="relative flex items-center">
                            <Phone className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                            <input
                              id="takeaway-phone"
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel"
                              required
                              value={takeawayForm.phone}
                              onChange={(e) =>
                                setTakeawayForm((p) => ({ ...p, phone: e.target.value }))
                              }
                              placeholder={CAFE_CONFIG.phone}
                              className="field-icon-input"
                            />
                          </div>
                        </Field>
                      </div>

                      <Field label="Email Address (optional, for status receipts)" htmlFor="takeaway-email">
                        <div className="relative flex items-center">
                          <Mail className="pointer-events-none absolute left-4 z-10 h-5 w-5 shrink-0 text-amber-700 dark:text-brand" />
                          <input
                            id="takeaway-email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            value={takeawayForm.email}
                            onChange={(e) =>
                              setTakeawayForm((p) => ({ ...p, email: e.target.value }))
                            }
                            placeholder="e.g. fatima@example.com"
                            className="field-icon-input"
                          />
                        </div>
                      </Field>
                    </div>

                    {/* Pickup Scheduling */}
                    <div className="space-y-3 sm:space-y-4 pt-1 sm:pt-2">
                      <p className={labelClass}>2. Preferred Pickup Slot</p>
                     <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                        <Field label="Pickup Date *" htmlFor="takeaway-date">
                          <DatePicker
                            id="takeaway-date"
                            min={minDate}
                            value={takeawayForm.pickupDate}
                            onChange={(e) =>
                              setTakeawayForm((p) => ({ ...p, pickupDate: e.target.value }))
                            }
                          />
                        </Field>

                        <Field label="Pickup Time *" htmlFor="takeaway-time">
                          <TimePicker
                            id="takeaway-time"
                            value={takeawayForm.pickupTime}
                            onChange={(e) =>
                             setTakeawayForm((p) => ({ ...p, pickupTime: e.target.value }))
                               }
                              />
                        </Field>
                      </div>
                    </div>

                    {/* Special Instructions */}
                    <div className="space-y-2 pt-2">
                      <Field label="Special Instructions (optional)" htmlFor="takeaway-instructions">
                        <textarea
                          id="takeaway-instructions"
                          rows={2}
                          maxLength={300}
                          value={takeawayForm.specialInstructions}
                          onChange={(e) =>
                            setTakeawayForm((p) => ({ ...p, specialInstructions: e.target.value }))
                          }
                          placeholder="e.g. Extra hot milk, sugar on the side, pack separately…"
                          className="min-h-[48px] w-full rounded-2xl border border-amber-900/25 bg-white p-3.5 text-base sm:text-xs text-ink outline-none transition focus:border-amber-700 dark:border-white/15 dark:bg-black/30 dark:text-ink resize-none"
                        />
                      </Field>
                    </div>

                    {/* Menu Items Selector */}
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between">
                        <p className={labelClass}>3. Select Menu Items</p>
                        <span className="text-xs text-ink-muted dark:text-ink-muted">
                          Trusted server pricing applied
                        </span>
                      </div>

                      {menuLoading ? (
                        <div className="grid gap-3 sm:grid-cols-2 py-2">
                          {Array.from({ length: 4 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-16 animate-pulse rounded-2xl border border-amber-900/10 bg-stone-200/70 dark:border-white/10 dark:bg-white/5"
                            />
                          ))}
                        </div>
                      ) : menuError ? (
                        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4 text-center text-xs">
                          <p className="font-semibold text-rose-600 dark:text-rose-400">{menuError}</p>
                          <button
                            type="button"
                            onClick={loadTakeawayMenu}
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-900 dark:bg-brand dark:text-espresso-deep"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        </div>
                      ) : menuItems.length === 0 ? (
                        <p className="text-xs text-ink-muted py-4">No menu items available right now.</p>
                      ) : (
                        <div className="grid gap-2.5 sm:gap-3 sm:grid-cols-2">
                          {menuItems.map((item) => {
                            const itemId = String(item._id);
                            const currentQty = takeawayCart[itemId] || 0;
                            const effectivePrice = item.discountedPrice || item.price;
                            return (
                              <div
                                key={itemId}
                                className={`flex items-center justify-between rounded-2xl border p-3.5 transition-all ${
                                  currentQty > 0
                                    ? "border-amber-800/40 bg-amber-100/60 dark:border-brand/40 dark:bg-card-elevated"
                                    : "border-amber-900/15 bg-amber-50/40 dark:border-white/10 dark:bg-black/20"
                                }`}
                              >
                                <div className="min-w-0 flex-1 pr-2">
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-xs font-bold text-ink dark:text-ink truncate">
                                      {item.name}
                                    </p>
                                    {item.discountPercentage > 0 && (
                                      <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                        -{item.discountPercentage}%
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-amber-800 dark:text-brand">
                                      Rs {effectivePrice}
                                    </span>
                                    {item.discountedPrice && (
                                      <span className="text-xs text-stone-400 line-through">
                                        Rs {item.price}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTakeawayCart((prev) => {
                                        const cur = prev[itemId] || 0;
                                        if (cur <= 1) {
                                          const next = { ...prev };
                                          delete next[itemId];
                                          return next;
                                        }
                                        return { ...prev, [itemId]: cur - 1 };
                                      })
                                    }
                                    disabled={currentQty === 0}
                                    aria-label={`Decrease quantity of ${item.name}`}
                                    className="flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded-xl border border-amber-900/20 bg-white/80 text-ink transition hover:bg-amber-200/60 disabled:opacity-30 dark:border-white/10 dark:bg-black/40 dark:text-ink"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>

                                  <span className="w-5 text-center text-xs font-bold text-ink dark:text-ink">
                                    {currentQty}
                                  </span>

                                  <button
                                    type="button"
                                    disabled={item.isAvailable === false}
                                    aria-label={`Increase quantity of ${item.name}`}
                                    onClick={() =>
                                      setTakeawayCart((prev) => ({
                                        ...prev,
                                        [itemId]: (prev[itemId] || 0) + 1,
                                      }))
                                    }
                                    className="flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded-xl border border-amber-900/20 bg-amber-800 text-white transition hover:bg-amber-900 disabled:opacity-30 disabled:cursor-not-allowed dark:border-brand dark:bg-brand dark:text-espresso-deep"
                                  >
                                    {item.isAvailable === false ? (
                                      <span className="text-xs font-bold">Out</span>
                                    ) : (
                                      <Plus className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </form>
                </div>

                {/* Right Column: Live Takeaway Cart Summary */}
                <aside className="min-w-0 lg:sticky lg:top-28 lg:col-span-5">
                  <div className={`${cardClass} overflow-hidden p-6 sm:p-7`}>
                    <div className="flex items-center gap-3 pb-4 border-b border-black/5 dark:border-white/10">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-800/10 dark:bg-amber-500/15 text-amber-800 dark:text-brand">
                        <ShoppingBag className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-bold text-ink dark:text-ink">
                          Takeaway Order Summary
                        </h3>
                        <p className="text-xs text-ink-muted dark:text-ink-muted">
                          Review selections before submission
                        </p>
                      </div>
                    </div>

                    {/* Selected items list */}
                    <div className="mt-4 divide-y divide-dashed divide-amber-900/20 dark:divide-white/10">
                      {Object.keys(takeawayCart).length === 0 ? (
                        <p className="py-6 text-center text-xs text-ink-muted dark:text-ink-muted">
                          Your takeaway bag is empty. Please select items from the menu.
                        </p>
                      ) : (
                        Object.entries(takeawayCart).map(([itemId, qty]) => {
                          const item = menuItems.find((m) => String(m._id) === itemId);
                          if (!item || qty === 0) return null;
                          const effectivePrice = item.discountedPrice || item.price;
                          return (
                            <div key={itemId} className="flex items-center justify-between gap-3 py-2 text-xs">
                              <span className="min-w-0 text-ink-muted dark:text-ink">
                                {item.name} × <strong>{qty}</strong>
                              </span>
                              <span className="font-semibold text-ink dark:text-ink">
                                Rs {effectivePrice * qty}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Total Calculation */}
                    {Object.keys(takeawayCart).length > 0 && (
                      <div className="mt-4 pt-4 border-t border-amber-900/15 dark:border-white/10 space-y-2">
                        <div className="flex justify-between items-center text-sm font-bold text-ink dark:text-ink">
                          <span>Total Amount</span>
                          <span className="text-lg text-amber-800 dark:text-brand">
                            Rs{" "}
                            {Object.entries(takeawayCart).reduce((sum, [id, qty]) => {
                              const it = menuItems.find((m) => String(m._id) === id);
                              const price = it?.discountedPrice || it?.price || 0;
                              return sum + price * qty;
                            }, 0)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Schedule Overview */}
                    {takeawayForm.pickupDate && (
                      <div className="mt-4 rounded-xl bg-amber-500/10 p-3 text-xs text-ink-muted dark:text-ink-muted space-y-1">
                        <div className="flex justify-between">
                          <span>Pickup Date:</span>
                          <strong className="text-ink dark:text-ink">
                            {takeawayForm.pickupDate}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Pickup Time:</span>
                          <strong className="text-ink dark:text-ink">
                            {takeawayForm.pickupTime}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Submit Order Action */}
                    <button
                      type="button"
                      onClick={submitTakeaway}
                      disabled={
                        takeawayStatus === "loading" ||
                        Object.keys(takeawayCart).length === 0 ||
                        !takeawayForm.name.trim() ||
                        !takeawayForm.phone.trim() ||
                        !takeawayForm.pickupDate
                      }
                      className="mt-6 w-full rounded-2xl bg-linear-to-r from-amber-700 via-amber-800 to-amber-900 py-3.5 text-xs font-bold uppercase tracking-widest text-white shadow-xl shadow-amber-950/20 transition-all duration-200 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 dark:from-[#C8956A] dark:via-[#B9855A] dark:to-[#A9774C] dark:text-espresso-deep"
                    >
                      {takeawayStatus === "loading" ? (
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Submitting Order…</span>
                        </div>
                      ) : (
                        <span>Place Takeaway Order</span>
                      )}
                    </button>

                    <p className="mt-3 text-center text-xs text-ink-muted dark:text-ink-muted">
                      Orders are marked as PENDING until confirmed by kitchen concierge.
                    </p>
                  </div>
                </aside>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: CUSTOMER BOOKING & ORDER STATUS TRACKER                            */}
        {/* ========================================================================= */}
        {activeTab === "status" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`${cardClass} mx-auto mt-12 max-w-xl p-6 sm:p-9`}
          >
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-800 dark:bg-amber-500/15 dark:text-brand">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-ink dark:text-ink">
                Check Reservation or Order Status
              </h2>
              <p className="mt-1 text-xs text-ink-muted dark:text-ink-muted leading-relaxed">
                Enter your unique booking or order reference with your verification phone or email to view live confirmation status and messages from our team.
              </p>
            </div>

            {/* Type selector: Table vs Takeaway */}
            <div className="mt-6 flex rounded-full border border-amber-900/15 bg-amber-50/50 p-1 dark:border-white/10 dark:bg-black/30">
              <button
                type="button"
                onClick={() => {
                  setLookupKind("booking");
                  setLookupResult(null);
                  setLookupError("");
                }}
                className={`flex-1 rounded-full py-2 text-xs font-semibold capitalize transition ${
                  lookupKind === "booking"
                    ? "bg-amber-800 text-white shadow dark:bg-brand dark:text-espresso-deep"
                    : "text-ink-muted dark:text-ink/70"
                }`}
              >
                Table Reservation
              </button>
              <button
                type="button"
                onClick={() => {
                  setLookupKind("takeaway");
                  setLookupResult(null);
                  setLookupError("");
                }}
                className={`flex-1 rounded-full py-2 text-xs font-semibold capitalize transition ${
                  lookupKind === "takeaway"
                    ? "bg-amber-800 text-white shadow dark:bg-brand dark:text-espresso-deep"
                    : "text-ink-muted dark:text-ink/70"
                }`}
              >
                Takeaway Order
              </button>
            </div>

            {lookupError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-400/40 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{lookupError}</span>
              </div>
            )}

            <form onSubmit={handleLookupSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="lookup-ref" className={labelClass}>
                  {lookupKind === "booking" ? "Booking Reference *" : "Order Reference *"}
                </label>
                <input
                  id="lookup-ref"
                  type="text"
                  required
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder={lookupKind === "booking" ? "e.g. BK-2026-123456" : "e.g. CB-2026-123456"}
                  className="mt-2 min-h-[48px] w-full rounded-2xl border border-amber-900/25 bg-white p-3 text-base sm:text-xs font-mono font-semibold text-ink outline-none transition focus:border-amber-700 dark:border-white/15 dark:bg-black/30 dark:text-ink"
                />
              </div>

              <div>
                <label htmlFor="lookup-contact" className={labelClass}>
                  Verification Contact (Phone or Email) *
                </label>
                <input
                  id="lookup-contact"
                  type="text"
                  required
                  value={lookupContact}
                  onChange={(e) => setLookupContact(e.target.value)}
                  placeholder={`e.g. ${CAFE_CONFIG.phone} or customer@email.com`}
                  className="mt-2 min-h-[48px] w-full rounded-2xl border border-amber-900/25 bg-white p-3 text-base sm:text-xs text-ink outline-none transition focus:border-amber-700 dark:border-white/15 dark:bg-black/30 dark:text-ink"
                />
              </div>

              <button
                type="submit"
                disabled={lookupLoading}
                className="mt-4 min-h-[48px] w-full rounded-2xl bg-amber-800 py-3 text-sm sm:text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-amber-900 disabled:opacity-50 dark:bg-brand dark:text-espresso-deep"
              >
                {lookupLoading ? "Searching Records…" : "Check Status"}
              </button>
            </form>

            {/* Lookup Result Card */}
            {lookupResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-6 rounded-2xl border border-amber-900/20 bg-amber-50/70 p-5 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-900/15 dark:border-white/10">
                  <div>
                    <span className="font-mono text-sm font-bold text-amber-800 dark:text-brand">
                      {lookupResult.bookingRef || lookupResult.orderNumber}
                    </span>
                    <p className="text-xs text-ink-muted uppercase font-semibold">
                      {lookupResult.kind === "booking" ? "Table Reservation" : "Takeaway Order"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                      lookupResult.status === "confirmed"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                        : lookupResult.status === "rejected"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        lookupResult.status === "confirmed"
                          ? "bg-emerald-500"
                          : lookupResult.status === "rejected"
                          ? "bg-rose-500"
                          : "bg-amber-500 animate-pulse"
                      }`}
                    />
                    {lookupResult.status}
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs text-ink-muted dark:text-ink">
                  <p className="text-sm font-semibold text-ink dark:text-[#f7eedf]">
                    Guest: {lookupResult.name || lookupResult.customerName}
                  </p>
                  <p>
                    Schedule:{" "}
                    <strong>
                      {lookupResult.date || lookupResult.pickupDate} at {lookupResult.time || lookupResult.pickupTime}
                    </strong>
                  </p>
                  {lookupResult.guests && (
                    <p>Party Size: <strong>{lookupResult.guests} Guests</strong></p>
                  )}
                  {lookupResult.totalAmount && (
                    <p>Total Amount: <strong>Rs {lookupResult.totalAmount}</strong></p>
                  )}
                  {lookupResult.items && (
                    <div className="mt-2 pt-2 border-t border-amber-900/10 dark:border-white/10">
                      <p className="font-semibold mb-1">Items:</p>
                      {lookupResult.items.map((it, i) => (
                        <p key={i} className="text-ink-muted dark:text-ink-muted">
                          • {it.name} × {it.quantity} (Rs {it.price * it.quantity})
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status Timeline */}
                <div className="mt-4">
                  <StatusTimeline
                    status={lookupResult.status || "pending"}
                    mode={lookupResult.kind === "booking" ? "booking" : "order"}
                  />
                  {lookupResult.kind === "takeaway" && lookupLastUpdated && (
                    <p className="mt-2 text-right text-xs text-ink-muted">
                      Last updated: {lookupLastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </p>
                  )}
                </div>

                {/* Status Message */}
                <div className="mt-4 rounded-xl bg-white/70 p-3.5 text-xs text-ink dark:bg-black/30 dark:text-ink leading-relaxed">
                  <p className="font-semibold text-amber-800 dark:text-brand mb-1">Status Summary</p>
                  {lookupResult.status === "confirmed" ? (
                    <p>Great news! Your {lookupResult.kind === "booking" ? "table reservation" : "takeaway order"} has been CONFIRMED. Thank you for choosing ChaiBean!</p>
                  ) : lookupResult.status === "ready" ? (
                    <p>Your takeaway order is READY for pickup at the ChaiBean counter!</p>
                  ) : lookupResult.status === "cancelled" ? (
                    <p>This {lookupResult.kind === "booking" ? "table reservation" : "takeaway order"} has been CANCELLED.</p>
                  ) : lookupResult.status === "rejected" ? (
                    <p>Unfortunately, your {lookupResult.kind === "booking" ? "table reservation" : "takeaway order"} has been REJECTED. We apologize for the inconvenience. Please contact us or try booking another available time.</p>
                  ) : (
                    <p>Your {lookupResult.kind === "booking" ? "table reservation" : "takeaway order"} is currently PENDING. Our concierge is reviewing your request.</p>
                  )}
                </div>

                {((lookupResult.kind === "booking" && ["pending", "confirmed"].includes(lookupResult.status)) ||
                  (lookupResult.kind === "takeaway" && lookupResult.status === "pending")) && (
                  <button
                    type="button"
                    disabled={lookupLoading}
                    onClick={handleCancelLookup}
                    className="mt-4 w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                  >
                    {lookupLoading ? "Cancelling..." : `Cancel ${lookupResult.kind === "booking" ? "Reservation" : "Pending Order"}`}
                  </button>
                )}

                {lookupResult.adminMessage && (
                  <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs">
                    <p className="font-bold text-amber-800 dark:text-brand">Latest Message from ChaiBean:</p>
                    <p className="mt-1 text-ink dark:text-ink">{lookupResult.adminMessage}</p>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}