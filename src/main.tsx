import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Proof from "./Proof";

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Proof />
  </StrictMode>,
);
