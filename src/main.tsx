import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ToastProvider } from "./state/toast";
import { CatalogosProvider } from "./state/catalogos";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <CatalogosProvider>
        <App />
      </CatalogosProvider>
    </ToastProvider>
  </StrictMode>,
);
