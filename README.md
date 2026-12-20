# Chess PDF to PGN

The window of [chess-pdf-pgn](https://github.com/tuliovianna-lab/chess-pdf-pgn), which turns a printed chess book in PDF into PGN.

**This project is only the interface.** Reading the pages, checking the moves and writing the PGN is the work of the chess-pdf-pgn library, which comes from [crates.io](https://crates.io/crates/chess-pdf-pgn). A change that alters the PGN belongs there, and everybody who uses the library gets it.

> Being built. The screens can be tried with invented books: `npm run dev`, and open `http://localhost:1430/prototype.html`. The app itself still opens the first window, which converts one book.

## Build it

You need Windows, [Rust](https://rustup.rs), [Node.js](https://nodejs.org) and the C++ tools of Visual Studio.

```
npm install
npm run tauri dev
```

`npm run tauri build` makes the installer, in `target/release/bundle/nsis/`.

Both first run `npm run resources`, which puts in `src-tauri/resources/` what goes beside the program: the model that reads the text (31 MB, downloaded once from Hugging Face), `DirectML.dll` and the libraries of Visual C++. The app that people install brings everything and has no code that uses the network.

To try a version of the library that is not published, put this in `.cargo/config.toml`, which Git leaves out:

```toml
[patch.crates-io]
chess-pdf-pgn = { path = "../chess-pdf-pgn" }
```

## Files

| Path | What it is |
|---|---|
| `src/App.tsx`, `src/components/` | The window, in React |
| `src/lib/model.ts` | All that the window shows and can ask for |
| `src/i18n/` | The words, in English and Portuguese |
| `src/prototype/` | The same window with invented books, to see every situation |
| `src-tauri/src/engine.rs` | The only file that talks to the library |
| `src-tauri/src/commands.rs` | What the window can ask for |
| `src-tauri/tauri.conf.json` | The window and the installer |
| `tools/` | Puts together the files that go beside the program |

## Licence

[MIT](LICENSE).
