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

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Main />
  </StrictMode>,
);
