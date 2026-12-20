//! The window of chess-pdf-pgn. Reading the book and making the games is the work of that library: see `engine.rs`.

// no black console window behind the app
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod engine;
mod explorer;
mod files;
mod outcome;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(engine::Engine::default())
        .manage(commands::Stopped::default())
        .invoke_handler(tauri::generate_handler![
            commands::convert_book,
            commands::stop_book,
            commands::find_books,
            commands::already_converted,
            commands::can_write,
            commands::open_file,
            commands::open_link,
            commands::open_licences,
            commands::versions,
        ])
        .run(tauri::generate_context!())
        .expect("the window cannot be opened");
}
