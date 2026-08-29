import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@experiential/ui-foundation/folio-fonts.css";
import "@experiential/ui-foundation/theme.css";
import "@experiential/ui-foundation/folio-components.css";
import "@experiential/ui-foundation/base.css";
import { DutyDesk } from "@experiential/game-duty-desk/ui";
import "@experiential/game-duty-desk/styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DutyDesk />
  </StrictMode>,
);
