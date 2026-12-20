//! Asks Windows to open things, as a double click would.

use std::{io, os::windows::process::CommandExt, path::Path, process::Command};

/// With the program that the person chose for this kind of file.
pub fn open(path: &Path) -> io::Result<()> {
    run(&format!("\"{}\"", path.display()))
}

/// Its folder, with the file selected.
pub fn show(path: &Path) -> io::Result<()> {
    run(&format!("/select,\"{}\"", path.display()))
}

pub fn browse(url: &str) -> io::Result<()> {
    run(&format!("\"{url}\""))
}

/// The Explorer has its own way to read quotes. Neither paths nor addresses have them inside.
fn run(argument: &str) -> io::Result<()> {
    Command::new("explorer.exe").raw_arg(argument).spawn().map(drop)
}
