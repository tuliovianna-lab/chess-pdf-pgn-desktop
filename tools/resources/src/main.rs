//! Puts in `src-tauri/resources/` what goes beside the program and is not in the repository: the model that reads the
//! text and, in Windows, the libraries that the engine needs to start.

use std::{
    error::Error,
    fs,
    ops::ControlFlow,
    path::{Path, PathBuf},
    process::Command,
};

use chess_pdf_pgn::Model;

type Result<T> = std::result::Result<T, Box<dyn Error>>;

fn main() -> Result<()> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().nth(2).ok_or("no project folder")?;
    let resources = root.join("src-tauri/resources");
    fs::create_dir_all(&resources)?;

    // the engine knows the address of the model, and checks what arrives
    Model::download(|_, _| ControlFlow::Continue(()))?;
    copy(&Model::path().ok_or("no data folder")?, &resources.join("chess-text.onnx"))?;

    if cfg!(windows) {
        copy(&directml(root)?, &resources.join("DirectML.dll"))?;
        let visual_cpp = visual_cpp()?;
        for name in ["msvcp140.dll", "msvcp140_1.dll", "vcruntime140.dll", "vcruntime140_1.dll"] {
            copy(&visual_cpp.join(name), &resources.join(name))?;
        }
    }
    Ok(())
}

fn copy(from: &Path, to: &Path) -> Result<()> {
    let bytes = fs::read(from).map_err(|e| format!("{}: {e}", from.display()))?;
    // an equal file is left alone, or the app would be built again
    if fs::read(to).is_ok_and(|old| old == bytes) {
        return Ok(());
    }
    fs::write(to, bytes)?;
    println!("{}", to.display());
    Ok(())
}

/// The one that came with the ONNX Runtime that this very build uses. Cargo tells the folder.
fn directml(root: &Path) -> Result<PathBuf> {
    let output = Command::new(std::env::var_os("CARGO").unwrap_or_else(|| "cargo".into()))
        .args(["build", "--locked", "--release", "--package", env!("CARGO_PKG_NAME"), "--message-format", "json"])
        .current_dir(root)
        .output()?;
    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).into());
    }
    String::from_utf8(output.stdout)?
        .lines()
        .filter_map(|line| serde_json::from_str::<serde_json::Value>(line).ok())
        .filter(|message| message["reason"] == "build-script-executed")
        .flat_map(|message| message["linked_paths"].as_array().cloned().unwrap_or_default())
        .filter_map(|path| Some(PathBuf::from(path.as_str()?.trim_start_matches("native=")).join("DirectML.dll")))
        .find(|path| path.is_file())
        .ok_or_else(|| "DirectML.dll is not beside ONNX Runtime".into())
}

/// The newest folder of libraries that Visual Studio allows to hand out.
fn visual_cpp() -> Result<PathBuf> {
    let programs = ["ProgramFiles", "ProgramFiles(x86)"].into_iter().filter_map(std::env::var_os);
    let mut found: Vec<(Vec<u32>, PathBuf)> = Vec::new();
    for year in programs.flat_map(|p| folders(&Path::new(&p).join("Microsoft Visual Studio"))) {
        for version in folders(&year).iter().flat_map(|edition| folders(&edition.join("VC/Redist/MSVC"))) {
            let number = version.file_name().unwrap_or_default().to_string_lossy();
            let number: Vec<u32> = number.split('.').filter_map(|n| n.parse().ok()).collect();
            let libraries = folders(&version.join("x64")).into_iter();
            found.extend(libraries.filter(|f| f.extension().is_some_and(|e| e == "CRT")).map(|f| (number.clone(), f)));
        }
    }
    found.into_iter().max().map(|(_, folder)| folder).ok_or_else(|| "the libraries of Visual C++ were not found".into())
}

fn folders(folder: &Path) -> Vec<PathBuf> {
    let entries = fs::read_dir(folder).into_iter().flatten().flatten();
    entries.map(|e| e.path()).filter(|p| p.is_dir()).collect()
}
