import { StrictMode, useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import "@/index.css";
import { connect, getModel, subscribe } from "@/lib/app";
import { ModelContext } from "@/lib/model";

function Main() {
  const model = useSyncExternalStore(subscribe, getModel);
  const [dropping, setDropping] = useState(false);
  useEffect(() => connect(setDropping), []);
  return (
    <ModelContext value={model}>
      <App dropping={dropping} />
    </ModelContext>
  );
}

// the list lives in this page: loading it again, with F5 or from the menu of the right button, would lose it
if (import.meta.env.PROD) {
  addEventListener("keydown", (event) => {
    if (event.key === "F5" || (event.ctrlKey && event.key.toLowerCase() === "r")) event.preventDefault();
  });
  addEventListener("contextmenu", (event) => {
    if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
  });
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Main />
  </StrictMode>,
);
