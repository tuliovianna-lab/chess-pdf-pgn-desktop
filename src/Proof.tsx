import { Channel, invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useState } from "react";

type Progress = { done: number; total: number };
type Converted = { pgn: string; games: number; moves: number; notes: number; noGraphics: string | null };

/** The smallest window that proves the app and the engine work together. Phase 2 puts the screens of `App.tsx` in its place. */
export default function Proof() {
  const [status, setStatus] = useState("");

  async function convert() {
    const pdf = await open({ filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (!pdf) return;
    const progress = new Channel<Progress>(({ done, total }) => setStatus(`${done} / ${total}`));
    try {
      const result = await invoke<Converted>("convert_book", { pdf, progress });
      setStatus(`${result.games} games, ${result.moves} moves, ${result.notes} to check: ${result.pgn}`);
    } catch (error) {
      setStatus(String(error));
    }
  }

  return (
    <main style={{ fontFamily: "system-ui", padding: 32 }}>
      <h1>Chess PDF to PGN</h1>
      <button type="button" onClick={convert}>Choose a PDF</button>
      <p role="status">{status}</p>
    </main>
  );
}
