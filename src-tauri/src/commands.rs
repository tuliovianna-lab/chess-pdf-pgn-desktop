//! What the window can ask for.

use std::{fs::File, io::Write, path::PathBuf};

use serde::Serialize;
use tauri::{AppHandle, Manager, ipc::Channel, path::BaseDirectory};

use crate::engine::Engine;

#[derive(Clone, Serialize)]
pub struct Progress {
    done: usize,
    total: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pgn: PathBuf,
    games: usize,
    moves: usize,
    notes: usize,
    no_graphics: Option<String>,
}

/// Writes the PGN beside the PDF. Never replaces one.
#[tauri::command]
pub async fn convert_book(app: AppHandle, pdf: PathBuf, progress: Channel<Progress>) -> Result<Summary, String> {
    let model = app.path().resolve("chess-text.onnx", BaseDirectory::Resource).map_err(|e| e.to_string())?;
    let work = move || {
        let result = app.state::<Engine>().convert(&model, &pdf, |done, total| {
            // the window may be gone
            let _ = progress.send(Progress { done, total });
        });
        let result = result.map_err(|e| e.to_string())?;
        let pgn = pdf.with_extension("pgn");
        let failed = |e: std::io::Error| format!("{}: {e}", pgn.display());
        File::create_new(&pgn).map_err(failed)?.write_all(result.book.pgn().as_bytes()).map_err(failed)?;
        Ok(Summary {
            games: result.book.games.len(),
            moves: result.book.count_moves(),
            notes: result.book.notes.len(),
            no_graphics: result.no_graphics,
            pgn,
        })
    };
    tauri::async_runtime::spawn_blocking(work).await.map_err(|e| e.to_string())?
}
