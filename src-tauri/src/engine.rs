//! The only file that talks to the chess-pdf-pgn library.

use std::{
    ops::ControlFlow,
    path::{Path, PathBuf},
    sync::{Mutex, PoisonError},
};

use chess_pdf_pgn::{Conversion, Device, Error, Language, Model, Options, Reader};

use crate::{
    files,
    outcome::{Failure, Note, Problem, Progress, Topic},
};

pub const VERSION: &str = chess_pdf_pgn::VERSION;

/// Opened with the first book, and kept for the next ones.
#[derive(Default)]
pub struct Engine(Mutex<Option<Open>>);

struct Open {
    reader: Reader,
    processor: bool,
}

pub struct Job<'a> {
    pub pdf: &'a Path,
    pub title: String,
    pub author: String,
    /// Leaves the graphics card alone.
    pub processor: bool,
}

/// The games of a book, or nothing when it was stopped.
pub struct Converted(Conversion);

impl Engine {
    /// `progress` is called the first time before any page is ready, and answers whether to stop.
    pub fn convert(
        &self,
        model: &Path,
        job: Job<'_>,
        mut progress: impl FnMut(Progress) -> ControlFlow<()>,
    ) -> Result<Option<Converted>, Failure> {
        // out of its place while it works: if it panics, the next book opens a new one
        let mut place = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        let mut open = match place.take().filter(|open| open.processor == job.processor) {
            Some(open) => open,
            None => Open { reader: open(model, job.processor)?, processor: job.processor },
        };
        let no_graphics = open.reader.no_graphics().is_some();
        let options = Options { title: job.title, author: job.author };
        let result =
            open.reader.convert_with(job.pdf, &options, |done, total| progress(Progress { done, total, no_graphics }));
        *place = Some(open);
        match result {
            Ok(book) => Ok(Some(Converted(book))),
            Err(Error::Cancelled) => Ok(None),
            Err(error) => Err(explain(error)),
        }
    }
}

fn open(model: &Path, processor: bool) -> Result<Reader, Failure> {
    let failed = |error: Error| Problem::Engine.because(error);
    let model = Model::from_file(model).map_err(failed)?;
    if processor { Reader::open_in(model, Device::Processor) } else { Reader::open(model) }.map_err(failed)
}

fn explain(error: Error) -> Failure {
    match error {
        Error::File { source, .. } => files::not_read(&source),
        Error::Password => Problem::Password.into(),
        Error::Pdf(_) => Problem::Damaged.into(),
        other => Problem::Unexpected.because(other),
    }
}

impl Converted {
    /// No moves and no position: it is not a chess book.
    pub fn is_empty(&self) -> bool {
        self.moves() == 0 && !self.0.games.iter().any(|g| g.tags.iter().any(|(name, _)| name == "FEN"))
    }

    pub fn games(&self) -> usize {
        self.0.games.len()
    }

    pub fn moves(&self) -> usize {
        self.0.count_moves()
    }

    pub fn pgn(&self) -> String {
        self.0.pgn()
    }

    /// What to check, as a file for people.
    pub fn list(&self, portuguese: bool) -> String {
        self.0.review(if portuguese { Language::Portuguese } else { Language::English })
    }

    /// What to check, in the order of the pages. Like in the file, equal notes of a page count once.
    pub fn notes(&self) -> Vec<Note> {
        let mut notes: Vec<Note> = Vec::new();
        for note in &self.0.notes {
            let topic = Topic { en: note.topic.name(Language::English), pt_br: note.topic.name(Language::Portuguese) };
            let text = note.text.split_whitespace().collect::<Vec<_>>().join(" ");
            let note = Note { page: note.page, topic, text };
            if !notes.contains(&note) {
                notes.push(note);
            }
        }
        notes.sort_by_key(|note| note.page);
        notes
    }
}

/// Where the model is: beside the program.
pub fn model_in(resources: &Path) -> PathBuf {
    resources.join("chess-text.onnx")
}
