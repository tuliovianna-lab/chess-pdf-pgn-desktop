//! The text of `THIRD_PARTY_NOTICES.md`.

use std::{error::Error, fs, io, path::Path, sync::LazyLock};

use regex::Regex;

use crate::Package;

static NOTICE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new("(?i)licen[cs]e|copying|copyright|notice|third.party").expect("valid pattern"));
static OTHER_CHOICE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new("(?i)apache|unlicense|copying").expect("valid pattern"));

pub fn build(mut rust: Vec<Package>, mut npm: Vec<Package>) -> Result<String, Box<dyn Error>> {
    let mut out = format!("{}\n", include_str!("header.md").replace("\r\n", "\n"));
    let registries = [
        (
            "[crates.io](https://crates.io), the public registry of Rust libraries",
            "https://crates.io/crates",
            &mut rust,
        ),
        (
            "[npm](https://www.npmjs.com), the public registry of JavaScript libraries",
            "https://www.npmjs.com/package",
            &mut npm,
        ),
    ];
    for (registry, address, packages) in registries {
        packages.sort_by(|a, b| (&a.name, &a.version).cmp(&(&b.name, &b.version)));
        out += &format!("Libraries from {registry}:\n\n| Library | Version | Licence | Source |\n|---|---|---|---|\n");
        for p in packages {
            let source = p.repository.as_deref().unwrap_or_default();
            out += &format!("| [{0}]({address}/{0}) | {1} | {2} | {source} |\n", p.name, p.version, p.license());
        }
        out += "\n";
    }
    for (text, users) in texts(&rust.iter().chain(&npm).collect::<Vec<_>>())? {
        out += &format!("## {}\n\n```text\n{text}\n```\n\n", users.join(", "));
    }
    Ok(out.trim_end().to_owned() + "\n")
}

/// The licence in the [project](https://github.com/wravery/webview2-rs) of webview2-com, whose packages leave it out.
const WEBVIEW2: &str = include_str!("webview2-com.txt");

/// A licence text and the libraries that have it.
type Text = (String, Vec<String>);

/// Each licence text once, with the libraries that have it.
fn texts(packages: &[&Package]) -> Result<Vec<Text>, Box<dyn Error>> {
    let mut texts: Vec<Text> = Vec::new();
    let mut add = |text: String, user: String| match texts.iter_mut().find(|(t, _)| *t == text) {
        Some((_, users)) => users.push(user),
        None => texts.push((text, vec![user])),
    };
    for &p in packages {
        // some libraries leave the file out, and another one of the same project has it
        let is_relative = |q: &Package| {
            let same_project = q.repository.is_some() && q.repository == p.repository;
            // the text of the MPL names nobody: it is the same for all
            q.license == p.license && (same_project || p.license() == "MPL-2.0")
        };
        let relatives = packages.iter().copied().filter(|q| is_relative(q));
        let mut found = None;
        for owner in std::iter::once(p).chain(relatives) {
            let files = files_of(owner)?;
            if !files.is_empty() {
                found = Some((owner, files));
                break;
            }
        }
        let Some((owner, files)) = found else {
            if !p.name.starts_with("webview2-com") {
                return Err(format!("no licence file: {}", p.name).into());
            }
            add(WEBVIEW2.replace("\r\n", "\n").trim().to_owned(), format!("{} {}", p.name, p.version));
            continue;
        };
        let of = if owner.name == p.name { String::new() } else { format!(" of {}", owner.name) };
        for file in files {
            let text = fs::read_to_string(owner.folder().join(&file)).map_err(|e| format!("{} {file}: {e}", p.name))?;
            let text = text.trim().lines().map(str::trim_end).collect::<Vec<_>>().join("\n");
            let user = format!("{} {} (`{file}`{of})", p.name, p.version);
            add(text, user);
        }
    }
    Ok(texts)
}

/// The licence files, also the ones of code that the library took from others, as paths from its folder.
fn files_of(package: &Package) -> io::Result<Vec<String>> {
    let mut files = Vec::new();
    list(package.folder(), "", &mut files)?;
    files.retain(|f| is_notice(f));
    let license = package.license().replace('/', " OR ");
    let choice = license.contains("MIT OR") || license.contains("OR MIT");
    if choice && files.iter().any(|f| name(f).to_uppercase().contains("MIT")) {
        files.retain(|f| !OTHER_CHOICE.is_match(name(f)));
    }
    files.sort();
    Ok(files)
}

fn list(folder: &Path, above: &str, files: &mut Vec<String>) -> io::Result<()> {
    for entry in fs::read_dir(folder)? {
        let entry = entry?;
        let path = format!("{above}{}", entry.file_name().to_string_lossy());
        if entry.file_name() == "node_modules" {
            continue; // other libraries, with their own place in the list
        }
        if entry.path().is_dir() {
            list(&entry.path(), &format!("{path}/"), files)?;
        } else {
            files.push(path);
        }
    }
    Ok(())
}

fn name(file: &str) -> &str {
    file.rsplit('/').next().unwrap_or(file)
}

/// A text file that is, or is in a folder that is, about licences.
fn is_notice(file: &str) -> bool {
    let extension = Path::new(file).extension().map(|e| e.to_string_lossy().to_lowercase());
    let is_text = matches!(extension.as_deref(), None | Some("md" | "txt"));
    (is_text || name(file).to_uppercase().starts_with("LICEN")) && file.split('/').any(|part| NOTICE.is_match(part))
}

#[cfg(test)]
mod tests {
    use super::is_notice;

    #[test]
    fn files_about_licences() {
        for yes in ["LICENSE", "LICENSE-MIT", "license.txt", "COPYING", "src/LICENSE.foo", "third-party/zlib/README.md"]
        {
            assert!(is_notice(yes), "{yes}");
        }
        for no in ["README.md", "src/lib.rs", "src/notice.rs", "notice.png"] {
            assert!(!is_notice(no), "{no}");
        }
    }
}
