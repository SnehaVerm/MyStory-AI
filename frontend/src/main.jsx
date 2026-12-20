import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

// Report only known page paths, without story IDs, query strings or fragments.
function sanitizePage(event) {
  const url = new URL(event.url, window.location.origin);
  const path = url.pathname.replace(/^\/story\/[^/]+\/?$/, "/story");
  if (!["/", "/login", "/signup", "/forgot-password", "/dashboard", "/universes", "/create", "/story"].includes(path)) {
    return null;
  }
  return { ...event, url: url.origin + path };
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
    {import.meta.env.PROD && <Analytics beforeSend={sanitizePage} />}
  </StrictMode>
);
