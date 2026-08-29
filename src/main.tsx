import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@experiential/ui-foundation/folio-fonts.css";
import "@experiential/ui-foundation/theme.css";
import "@experiential/ui-foundation/folio-components.css";
import "@experiential/ui-foundation/base.css";
import App from "@experiential/game-yoil-genius/ui";
import { HandoffLab } from "@experiential/game-handoff-lab/ui";
import { PatchRoom } from "@experiential/game-patch-room/ui";
import { StarterHome } from "./StarterHome";
import "@experiential/game-yoil-genius/styles.css";
import "@experiential/game-handoff-lab/styles.css";
import "@experiential/game-patch-room/styles.css";
import "./starter.css";

const surface = 
  location.pathname === "/" ? <PatchRoom /> :
  location.pathname === "/patch" ? <PatchRoom /> :
  location.pathname === "/starter" ? <StarterHome /> :
  location.pathname === "/handoff" ? <HandoffLab /> :
  location.pathname === "/yoil" ? <App /> :
  <PatchRoom />;

createRoot(document.getElementById("root")!).render(<StrictMode>{surface}</StrictMode>);
