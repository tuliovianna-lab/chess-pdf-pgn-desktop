/** The prototype: the real screens with invented books. `npm run dev`, and open /prototype.html. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/index.css";
import { Bench } from "./Bench";
import { FakeApp } from "./FakeApp";

const inside = new URLSearchParams(location.search).has("app");

createRoot(document.getElementById("root") as HTMLElement).render(<StrictMode>{inside ? <FakeApp /> : <Bench />}</StrictMode>);
