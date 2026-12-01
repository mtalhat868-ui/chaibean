import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import ErrorBoundary from "./components/ErrorBoundary";
import App from "./App";

// Ensure browser never restores an unwanted scroll position on homepage refresh
if (typeof window !== "undefined") {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }
  if (!window.location.pathname.startsWith("/admin")) {
    window.scrollTo(0, 0);
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
