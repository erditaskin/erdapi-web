import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppDataProvider } from "./lib/data/query/AppDataProvider";
import { AppLeaveGuardProvider } from "./lib/ui/components/AppLeaveGuard/AppLeaveGuardProvider";
import { AppOverlayProvider } from "./lib/ui/components/AppOverlay/AppOverlayProvider";
import { AdministrationPage } from "./pages/administration/AdministrationPage";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");
createRoot(root).render(
  <StrictMode>
    <AppDataProvider>
      <AppOverlayProvider>
        <AppLeaveGuardProvider>
          <AdministrationPage />
        </AppLeaveGuardProvider>
      </AppOverlayProvider>
    </AppDataProvider>
  </StrictMode>,
);
