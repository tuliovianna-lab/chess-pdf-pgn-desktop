//! Finds the PDFs, and writes the PGN without ever replacing a file.

use std::{
    ffi::OsString,
    fs::{self, File},
    io::{self, ErrorKind, Write},
    path::{Path, PathBuf},
};

use serde::Serialize;

use crate::outcome::{Failure, Problem};

#[derive(Debug, Default, PartialEq, Serialize)]
pub struct Found {
    pub pdfs: Vec<PathBuf>,
    /// The ones inside the folders of a folder.
    pub deeper: Vec<PathBuf>,
}

/// The PDFs among these files and folders, in the order of their names.
pub fn find(paths: &[PathBuf]) -> Found {
    let mut found = Found::default();
    for path in paths {
        if path.is_dir() {
            let (pdfs, folders) = inside(path);
            found.pdfs.extend(pdfs);
            folders.iter().for_each(|folder| dig(folder, &mut found.deeper));
        } else if is_pdf(path) {
            found.pdfs.push(path.clone());
        }
    }
    found
}

fn dig(folder: &Path, pdfs: &mut Vec<PathBuf>) {
    let (here, folders) = inside(folder);
    pdfs.extend(here);
    folders.iter().for_each(|folder| dig(folder, pdfs));
}

/// The PDFs and the folders of a folder. One that cannot be opened has nothing.
fn inside(folder: &Path) -> (Vec<PathBuf>, Vec<PathBuf>) {
    let (mut pdfs, mut folders) = (Vec::new(), Vec::new());
    for entry in fs::read_dir(folder).into_iter().flatten().flatten() {
        // a link to a folder is not followed: it could go round for ever
        match entry.file_type() {
            Ok(kind) if kind.is_dir() => folders.push(entry.path()),
            Ok(_) if is_pdf(&entry.path()) => pdfs.push(entry.path()),
            _ => {}
        }
    }
    pdfs.sort_by_key(|path| path.to_string_lossy().to_lowercase());
    folders.sort_by_key(|path| path.to_string_lossy().to_lowercase());
    (pdfs, folders)
}

fn is_pdf(path: &Path) -> bool {
    path.extension().is_some_and(|e| e.eq_ignore_ascii_case("pdf"))
}

/// The folder where the PGN of this PDF goes.
pub fn destination<'a>(pdf: &'a Path, folder: Option<&'a Path>) -> &'a Path {
    folder.or(pdf.parent()).unwrap_or(Path::new("."))
}

pub fn already_converted(pdf: &Path, folder: Option<&Path>) -> bool {
    destination(pdf, folder).join(named(pdf, 1, ".pgn")).exists()
}

/// "Book.pgn" and, from the second on, "Book (2).pgn".
fn named(pdf: &Path, number: u32, ending: &str) -> OsString {
    let mut name = pdf.file_stem().unwrap_or_default().to_owned();
    if number > 1 {
        name.push(format!(" ({number})"));
    }
    name.push(ending);
    name
}

/// Says now what would only be known after minutes of reading: whether a file can be written there.
pub fn try_folder(folder: &Path) -> Result<(), Failure> {
    let probe = folder.join(format!(".chess-pdf-pgn-{}.tmp", std::process::id()));
    write_new(&probe, "test").and_then(|()| fs::remove_file(&probe)).map_err(|e| not_written(&e))
}

pub struct Written {
    pub pgn: PathBuf,
    pub list: Option<PathBuf>,
}

/// Writes the PGN and the list beside it, with the first name that is free for both.
pub fn write(pdf: &Path, folder: &Path, pgn: &str, list: Option<&str>) -> Result<Written, Failure> {
    for number in 1.. {
        let pgn_path = folder.join(named(pdf, number, ".pgn"));
        let list_path = folder.join(named(pdf, number, ".review.md"));
        if list.is_some() && list_path.exists() {
            continue;
        }
        match write_new(&pgn_path, pgn) {
            Err(e) if e.kind() == ErrorKind::AlreadyExists => continue,
            result => result.map_err(|e| not_written(&e))?,
        }
        if let Some(list) = list {
            // the book is safe by now: without the list, it is still worth having
            let written = write_new(&list_path, list).is_ok();
            return Ok(Written { pgn: pgn_path, list: written.then_some(list_path) });
        }
        return Ok(Written { pgn: pgn_path, list: None });
    }
    Err(Problem::Folder.into())
}

/// Writes a file that does not exist yet. Half a file is not left behind.
fn write_new(path: &Path, text: &str) -> io::Result<()> {
    let mut file = File::create_new(path)?;
    let written = file.write_all(text.as_bytes()).and_then(|()| file.sync_all());
    drop(file);
    if written.is_err() {
        let _ = fs::remove_file(path);
    }
    written
}

fn not_written(error: &io::Error) -> Failure {
    match error.kind() {
        ErrorKind::StorageFull | ErrorKind::QuotaExceeded => Problem::Space.into(),
        _ => Problem::Folder.into(),
    }
}

pub fn not_read(error: &io::Error) -> Failure {
    // in Windows: the drive is not ready, the network path is not there, the device is not connected
    let unplugged = matches!(error.raw_os_error(), Some(21 | 53 | 67 | 1167));
    match error.kind() {
        ErrorKind::NotFound | ErrorKind::NotADirectory => Problem::Missing.into(),
        _ if unplugged => Problem::Missing.into(),
        _ => Problem::Blocked.into(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// An empty folder, deleted at the end.
    struct Folder(PathBuf);

    impl Folder {
        fn new(name: &str) -> Self {
            let path = std::env::temp_dir().join(format!("chess-pdf-pgn-desktop-{}-{name}", std::process::id()));
            let _ = fs::remove_dir_all(&path);
            fs::create_dir_all(&path).expect("a folder");
            Self(path)
        }

        fn put(&self, name: &str, text: &str) -> PathBuf {
            let path = self.0.join(name);
            fs::create_dir_all(path.parent().expect("a parent")).expect("a folder");
            fs::write(&path, text).expect("a file");
            path
        }

        fn names(&self) -> Vec<String> {
            let mut names: Vec<String> = fs::read_dir(&self.0)
                .expect("the folder")
                .map(|e| e.expect("a file").file_name().to_string_lossy().into_owned())
                .collect();
            names.sort();
            names
        }
    }

    impl Drop for Folder {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn a_file_is_never_replaced() {
        let folder = Folder::new("names");
        let pdf = folder.put("Rooks vol. 2.pdf", "");
        assert!(!already_converted(&pdf, None));
        for text in ["first", "second", "third"] {
            write(&pdf, &folder.0, text, Some("list")).expect("written");
        }
        assert!(already_converted(&pdf, None) && already_converted(&pdf, Some(&folder.0)));
        let read = |name| fs::read_to_string(folder.0.join(name)).expect("the file");
        assert_eq!(read("Rooks vol. 2.pgn"), "first");
        assert_eq!(read("Rooks vol. 2 (2).pgn"), "second");
        assert_eq!(read("Rooks vol. 2 (3).pgn"), "third");
        assert_eq!(read("Rooks vol. 2 (3).review.md"), "list");
    }

    #[test]
    fn a_list_without_its_pgn_is_kept_too() {
        let folder = Folder::new("list");
        let pdf = folder.put("a.pdf", "");
        folder.put("a.review.md", "by hand");
        let written = write(&pdf, &folder.0, "games", Some("list")).expect("written");
        assert_eq!(written.pgn, folder.0.join("a (2).pgn"));
        assert_eq!(fs::read_to_string(folder.0.join("a.review.md")).expect("the list"), "by hand");
        // and it does not matter when no list is written
        assert_eq!(write(&pdf, &folder.0, "games", None).expect("written").pgn, folder.0.join("a.pgn"));
    }

    #[test]
    fn the_folder_is_tried_before() {
        let folder = Folder::new("try");
        assert!(try_folder(&folder.0).is_ok());
        assert!(folder.names().is_empty());
        let failure = try_folder(&folder.0.join("not here")).expect_err("no folder");
        assert_eq!(failure.problem, Problem::Folder);
    }

    #[test]
    fn files_and_folders() {
        let folder = Folder::new("find");
        let one = folder.put("shelf/b.PDF", "");
        let two = folder.put("shelf/A.pdf", "");
        let deep = folder.put("shelf/old/more/c.pdf", "");
        folder.put("shelf/notes.txt", "");
        let loose = folder.put("loose.pdf", "");
        let text = folder.put("loose.txt", "");
        let found = find(&[folder.0.join("shelf"), loose.clone(), text]);
        assert_eq!(found, Found { pdfs: vec![two, one, loose], deeper: vec![deep] });
        assert_eq!(find(&[folder.0.join("not here")]), Found::default());
    }

    #[test]
    fn reasons() {
        let not_there = fs::read("no-such-folder/no-such-file.pdf").expect_err("not there");
        assert_eq!(not_read(&not_there).problem, Problem::Missing);
        assert_eq!(not_read(&ErrorKind::PermissionDenied.into()).problem, Problem::Blocked);
        assert_eq!(not_written(&ErrorKind::StorageFull.into()).problem, Problem::Space);
    }
}
