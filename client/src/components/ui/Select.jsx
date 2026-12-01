import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Custom accessible Select (listbox) component that adheres to ChaiBean light/dark themes
 * without browser-native blue option highlights.
 */
export function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select an option…",
  className = "",
  id,
  "aria-label": ariaLabel,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function openMenu() {
    if (disabled) return;
    const currentIdx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
    setOpen(true);
  }

  function handleSelect(option) {
    onChange?.(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (disabled) return;

    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
        break;
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1 < options.length ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : options.length - 1));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (activeIndex >= 0 && options[activeIndex]) {
          handleSelect(options[activeIndex]);
        }
        break;
      default:
        break;
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-stone-900 outline-none transition hover:border-amber-700/50 focus-visible:ring-2 focus-visible:ring-amber-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-[#0e0a07] dark:text-[#f5f0e8] dark:hover:border-[#c4956a]/50 dark:focus-visible:ring-[#c4956a]"
      >
        <span className={`truncate ${selectedOption ? "" : "text-stone-500 dark:text-[#ede8df]/60"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-stone-500 transition-transform duration-200 dark:text-[#ede8df]/65 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          className="absolute left-0 right-0 z-[65] mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-amber-900/15 bg-white py-1.5 shadow-xl outline-none dark:border-white/10 dark:bg-[#1a130e]"
        >
          {options.length === 0 ? (
            <li className="px-3.5 py-2 text-xs text-stone-500 dark:text-[#ede8df]/60">
              No options available
            </li>
          ) : (
            options.map((option, idx) => {
              const isSelected = option.value === value;
              const isHighlighted = idx === activeIndex;
              return (
                <li
                  key={option.value}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(option);
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors ${
                    isSelected
                      ? "bg-amber-100 font-semibold text-amber-950 dark:bg-white/10 dark:text-[#c4956a]"
                      : isHighlighted
                      ? "bg-amber-50 text-stone-900 dark:bg-white/5 dark:text-[#f5f0e8]"
                      : "text-stone-800 hover:bg-amber-50 dark:text-[#ede8df]/85 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-amber-800 dark:text-[#c4956a]" />
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

export default Select;
