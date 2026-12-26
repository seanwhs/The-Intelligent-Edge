import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./styles.css";

// Vite always ends BASE_URL with "/". react-router basename must not be "/"
// (omit it for root deploys; strip trailing slash for GH Pages /repo-name/).
const rawBase = import.meta.env.BASE_URL ?? "/";
const basename = rawBase === "/" ? undefined : rawBase.replace(/\/$/, "");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
