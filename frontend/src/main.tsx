import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { CompanionProvider } from "./state/companion";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CompanionProvider>
      <App />
    </CompanionProvider>
  </StrictMode>
);
