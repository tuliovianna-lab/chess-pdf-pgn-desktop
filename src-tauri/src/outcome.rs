//! What the window receives about a book. The same names are in `src/lib/books.ts`.

use serde::Serialize;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Progress {
    pub done: usize,
    pub total: usize,
    /// The graphics card was wanted and cannot be used.
    pub no_graphics: bool,
}

#[derive(Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Outcome {
    Done {
        games: usize,
        moves: usize,
        notes: Vec<Note>,
        pgn: String,
        list: Option<String>,
    },
    /// There is no chess in it, so no file was written.
    Empty,
    Stopped,
    Failed(Failure),
}

/// Something to check by hand.
#[derive(Clone, Serialize, PartialEq, Eq)]
pub struct Note {
    pub page: u32,
    pub topic: Topic,
    pub text: String,
}

/// In the two languages, because the one of the window may change later.
#[derive(Clone, Serialize, PartialEq, Eq)]
pub struct Topic {
    pub en: &'static str,
    #[serde(rename = "pt-BR")]
    pub pt_br: &'static str,
}

#[derive(Debug, Serialize)]
pub struct Failure {
    pub problem: Problem,
    /// What the engine or the system said, in English, when the window has nothing better to say.
    pub detail: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Problem {
    Password,
    Damaged,
    /// The PDF is no longer there.
    Missing,
    /// The PDF is there, but cannot be read.
    Blocked,
    /// The folder of the PGN does not accept it.
    Folder,
    /// The disk is full.
    Space,
    /// The engine did not start.
    Engine,
    Unexpected,
}

impl From<Problem> for Failure {
    fn from(problem: Problem) -> Self {
        Self { problem, detail: None }
    }
}

impl Problem {
    pub fn because(self, detail: impl ToString) -> Failure {
        Failure { problem: self, detail: Some(detail.to_string()) }
    }
}
