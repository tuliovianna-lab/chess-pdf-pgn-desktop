//! Checks that every dependency has a permissive licence, and writes `THIRD_PARTY_NOTICES.md`: the licences of the
//! libraries that go into the program.
//!
//! Usage: `cargo run -p licences [-- --check]`. With `--check` nothing is written, and it fails when the file is not up
//! to date.

mod expression;
mod notices;

use std::{
    collections::{BTreeMap, HashSet},
    error::Error,
    fs,
    path::Path,
    process::{Command, ExitCode},
};

use serde::Deserialize;

/// A library, as `cargo metadata` describes it.
#[derive(Deserialize)]
struct Package {
    name: String,
    version: String,
    license: Option<String>,
    repository: Option<String>,
    /// Nothing for the packages of this project and the ones of npm.
    source: Option<String>,
    manifest_path: String,
}

impl Package {
    fn license(&self) -> &str {
        self.license.as_deref().unwrap_or("unknown")
    }

    fn folder(&self) -> &Path {
        Path::new(&self.manifest_path).parent().expect("the folder of Cargo.toml")
    }
}

#[derive(Deserialize)]
struct Metadata {
    packages: Vec<Package>,
}

/// The system that the app is for. Without it, the libraries of the windows of Linux and Mac would be here too.
const SYSTEM: &str = "x86_64-pc-windows-msvc";

/// What a command of cargo writes, for this project.
fn cargo(root: &Path, arguments: &[&str]) -> Result<String, Box<dyn Error>> {
    let mut command = Command::new(std::env::var_os("CARGO").unwrap_or_else(|| "cargo".into()));
    let output = command.args(arguments).args(["--locked", "--manifest-path"]).arg(root.join("Cargo.toml")).output()?;
    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).into());
    }
    Ok(String::from_utf8(output.stdout)?)
}

/// The Rust libraries inside the program.
fn from_rust(root: &Path) -> Result<Vec<Package>, Box<dyn Error>> {
    let metadata = cargo(root, &["metadata", "--format-version", "1", "--filter-platform", SYSTEM])?;
    let metadata: Metadata = serde_json::from_str(&metadata)?;
    // unlike the metadata, the tree tells what a library uses from what only its build uses
    let tree = ["tree", "-p", "chess-pdf-pgn-desktop", "-e", "normal", "--target", SYSTEM, "--prefix", "none"];
    let tree = cargo(root, &[&tree[..], &["--format", "{p}"]].concat())?;
    let inside: HashSet<(&str, &str)> = tree
        .lines()
        .filter_map(|line| {
            let mut words = line.split(' ');
            Some((words.next()?, words.next()?.strip_prefix('v')?))
        })
        .collect();
    let is_inside = |p: &Package| p.source.is_some() && inside.contains(&(p.name.as_str(), p.version.as_str()));
    Ok(metadata.packages.into_iter().filter(is_inside).collect())
}

/// What npm wrote in `package-lock.json` about a library.
#[derive(Deserialize)]
struct Locked {
    version: Option<String>,
    license: Option<String>,
    #[serde(default)]
    dev: bool,
}

#[derive(Deserialize)]
struct Lock {
    packages: BTreeMap<String, Locked>,
}

/// The JavaScript libraries of the window: the ones that `package.json` does not say are only for the build.
fn from_npm(root: &Path) -> Result<Vec<Package>, Box<dyn Error>> {
    let lock: Lock = serde_json::from_str(&fs::read_to_string(root.join("package-lock.json"))?)?;
    let packages = lock.packages.into_iter().filter(|(folder, locked)| !folder.is_empty() && !locked.dev);
    Ok(packages
        .map(|(folder, locked)| Package {
            name: folder.rsplit("node_modules/").next().unwrap_or(&folder).to_owned(),
            version: locked.version.unwrap_or_default(),
            license: locked.license,
            repository: None,
            source: None,
            manifest_path: root.join(&folder).join("package.json").to_string_lossy().into_owned(),
        })
        .collect())
}

fn run(check: bool) -> Result<(), Box<dyn Error>> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().nth(2).expect("the folder of the project");
    let (rust, npm) = (from_rust(root)?, from_npm(root)?);
    let refused: Vec<String> = rust
        .iter()
        .chain(&npm)
        .filter(|p| !expression::allowed(p.license()))
        .map(|p| format!("{} {}: {}", p.name, p.version, p.license()))
        .collect();
    if !refused.is_empty() {
        return Err(format!("licence not allowed:\n{}", refused.join("\n")).into());
    }
    println!("{} libraries in Rust and {} in JavaScript, all with an allowed licence", rust.len(), npm.len());

    let text = notices::build(rust, npm)?;
    let file = root.join("THIRD_PARTY_NOTICES.md");
    if !check {
        fs::write(&file, text)?;
        println!("THIRD_PARTY_NOTICES.md written");
    } else if fs::read_to_string(&file)?.replace("\r\n", "\n") == text {
        println!("THIRD_PARTY_NOTICES.md is up to date");
    } else {
        return Err("THIRD_PARTY_NOTICES.md is out of date: npm run licences".into());
    }
    Ok(())
}

fn main() -> ExitCode {
    let check = match std::env::args().skip(1).collect::<Vec<_>>().as_slice() {
        [] => false,
        [only] if only == "--check" => true,
        _ => {
            eprintln!("usage: cargo run -p licences [-- --check]");
            return ExitCode::FAILURE;
        }
    };
    match run(check) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}
