//! The window of chess-pdf-pgn. Reading the book and making the games is the work of that library: see `engine.rs`.

// no black console window behind the app
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod engine;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(engine::Engine::default())
        .invoke_handler(tauri::generate_handler![commands::convert_book])
        .run(tauri::generate_context!())
        .expect("the window cannot be opened");
}
