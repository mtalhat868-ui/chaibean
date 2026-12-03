import { useState, useEffect } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { setToastEmitter } from "../../lib/toast";

export function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    setToastEmitter((message, type = "success", duration = 4000) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    });

    return () => {
      setToastEmitter(null);
    };
  }, []);

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
    error: <AlertCircle className="h-5 w-5 text-rose-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
    info: <Info className="h-5 w-5 text-sky-500" />,
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 sm:max-w-sm z-[70] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-4 text-xs font-semibold text-stone-800 shadow-xl transition-all duration-300 dark:border-white/10 dark:bg-[#16100b] dark:text-[#f5f0e8]"
        >
          {icons[t.type] || icons.info}
          <span>{t.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
            className="ml-2 rounded-lg p-1.5 text-stone-500 hover:text-stone-800 dark:text-[#ede8df]/65 dark:hover:text-[#f5f0e8] outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastContainer;
