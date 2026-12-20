//! What the window can ask for.

use std::{
    ops::ControlFlow,
    path::{Path, PathBuf},
    sync::atomic::{AtomicU32, Ordering},
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State, async_runtime::spawn_blocking, ipc::Channel};

use crate::{
    engine::{self, Engine, Job},
    explorer,
    files::{self, Found},
    outcome::{Failure, Outcome, Problem, Progress},
};

/// The last conversion that the person stopped. The window numbers them, so a late request cannot stop the next one.
#[derive(Default)]
pub struct Stopped(AtomicU32);

#[derive(Deserialize)]
pub struct Request {
    run: u32,
    pdf: PathBuf,
    title: String,
    author: String,
    /// Where the PGN goes. Nothing is beside the PDF.
    folder: Option<PathBuf>,
    list: bool,
    portuguese: bool,
    processor: bool,
}

#[tauri::command]
pub async fn convert_book(app: AppHandle, request: Request, progress: Channel<Progress>) -> Outcome {
    let work = move || convert(&app, &request, &progress).unwrap_or_else(Outcome::Failed);
    // a mistake in one book does not close the window
    spawn_blocking(work).await.unwrap_or_else(|e| Outcome::Failed(Problem::Unexpected.because(e)))
}

fn convert(app: &AppHandle, request: &Request, progress: &Channel<Progress>) -> Result<Outcome, Failure> {
    let Request { run, pdf, title, author, folder, list, portuguese, processor } = request;
    let stopped = || app.state::<Stopped>().0.load(Ordering::Relaxed) == *run;
    let folder = files::destination(pdf, folder.as_deref());
    // a PDF that went away also takes its folder: that is what there is to say
    std::fs::metadata(pdf).map_err(|e| files::not_read(&e))?;
    files::try_folder(folder)?;

    let resources = app.path().resource_dir().map_err(|e| Problem::Engine.because(e))?;
    let job = Job { pdf, title: title.clone(), author: author.clone(), processor: *processor };
    let book = app.state::<Engine>().convert(&engine::model_in(&resources), job, |now| {
        // the window may be gone
        let _ = progress.send(now);
        if stopped() { ControlFlow::Break(()) } else { ControlFlow::Continue(()) }
    })?;
    let Some(book) = book.filter(|_| !stopped()) else { return Ok(Outcome::Stopped) };
    if book.is_empty() {
        return Ok(Outcome::Empty);
    }
    let notes = book.notes();
    let list = (*list && !notes.is_empty()).then(|| book.list(*portuguese));
    let written = files::write(pdf, folder, &book.pgn(), list.as_deref())?;
    let text = |path: &Path| path.to_string_lossy().into_owned();
    Ok(Outcome::Done {
        games: book.games(),
        moves: book.moves(),
        notes,
        pgn: text(&written.pgn),
        list: written.list.as_deref().map(text),
    })
}

#[tauri::command]
pub fn stop_book(run: u32, stopped: State<'_, Stopped>) {
    stopped.0.store(run, Ordering::Relaxed);
}

#[tauri::command]
pub async fn find_books(paths: Vec<PathBuf>) -> Found {
    files::find(&paths)
}

/// For each PDF, whether there is already a PGN with its name.
#[tauri::command]
pub async fn already_converted(pdfs: Vec<PathBuf>, folder: Option<PathBuf>) -> Vec<bool> {
    pdfs.iter().map(|pdf| files::already_converted(pdf, folder.as_deref())).collect()
}

#[tauri::command]
pub async fn can_write(folder: PathBuf) -> bool {
    files::try_folder(&folder).is_ok()
}

/// Opens a file that this app wrote, or shows it in its folder. Answers whether it is still there.
#[tauri::command]
pub async fn open_file(path: PathBuf, show: bool) -> bool {
    let ours = path.extension().is_some_and(|e| e == "pgn" || e == "md");
    if !ours || !path.is_file() {
        return false;
    }
    if show { explorer::show(&path) } else { explorer::open(&path) }.is_ok()
}

#[tauri::command]
pub fn open_link(url: &str) {
    // only the pages of this project
    if url.starts_with("https://github.com/tuliovianna-lab/") && !url.contains('"') {
        let _ = explorer::browse(url);
    }
}

#[derive(Serialize)]
pub struct Versions {
    app: String,
    engine: &'static str,
}

#[tauri::command]
pub fn versions(app: AppHandle) -> Versions {
    Versions { app: app.package_info().version.to_string(), engine: engine::VERSION }
}
