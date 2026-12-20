//! The only file that talks to the chess-pdf-pgn library.

use std::{
    ops::ControlFlow,
    path::Path,
    sync::{Mutex, PoisonError},
};

use chess_pdf_pgn::{Conversion, Error, Model, Options, Reader};

/// Opened with the first book, and kept for the next ones.
#[derive(Default)]
pub struct Engine(Mutex<Option<Reader>>);

pub struct Converted {
    pub book: Conversion,
    /// Why the graphics card is not in use.
    pub no_graphics: Option<String>,
}

impl Engine {
    /// `progress` receives the pages that are ready and the total.
    pub fn convert(&self, model: &Path, pdf: &Path, progress: impl Fn(usize, usize)) -> Result<Converted, Error> {
        // out of its place while it works: if it panics, the next book opens a new one
        let mut place = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        let mut reader = match place.take() {
            Some(reader) => reader,
            None => Reader::open(Model::from_file(model)?)?,
        };
        let result = reader.convert_with(pdf, &Options::default(), |done, total| {
            progress(done, total);
            ControlFlow::Continue(())
        });
        let no_graphics = reader.no_graphics().map(str::to_owned);
        *place = Some(reader);
        Ok(Converted { book: result?, no_graphics })
    }
}
