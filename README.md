# Chess PDF to PGN

The window of [chess-pdf-pgn](https://github.com/tuliovianna-lab/chess-pdf-pgn), which turns a printed chess book in PDF into PGN.

**This project is only the interface.** Reading the pages, checking the moves and writing the PGN is the work of the chess-pdf-pgn library, which comes from [crates.io](https://crates.io/crates/chess-pdf-pgn). A change that alters the PGN belongs there, and everybody who uses the library gets it.

> Being built. It already converts books, one after another, but there is no installer to download yet.

## Use it

1. Drop PDFs or a folder on the window, or choose them with the buttons.
2. Correct the title and the author with the pencil, if you want. They go into the PGN.
3. Choose where the PGN goes: beside each PDF, or in a folder of yours.
4. Press **Convert**. You can stop, skip a book, or add more while it works.

A book that does not work, because it has a password or is damaged, says why, and the next one goes on. Books of exercises, with a diagram and its solution, may come out with few games or none: the engine puts together games and variations.

Each book that is ready tells how many places there are to check, page by page. No printed book comes out perfect. The same list is saved beside the PGN, in a file that ends in `.review.md`; it can be turned off in the settings.

A file that already exists is never replaced, because it may have corrections made by hand. The book appears as already converted, and **Convert again** writes `Book (2).pgn`.

Everything happens in your computer: books are not sent anywhere.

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
| `src/lib/app.ts` | The real app behind the screens: the list and the conversion, one book at a time |
| `src/lib/commands.ts` | The calls to the Rust side |
| `src/i18n/` | The words, in English and Portuguese |
| `src/prototype/` | The same window with invented books, to see every situation: `npm run dev`, and open `http://localhost:1430/prototype.html` |
| `src-tauri/src/engine.rs` | The only file that talks to the library |
| `src-tauri/src/commands.rs` | What the window can ask for |
| `src-tauri/src/outcome.rs` | What it receives about a book |
| `src-tauri/src/files.rs` | Finds the PDFs, and writes without replacing |
| `src-tauri/src/explorer.rs` | Opens the PGN and its folder |
| `src-tauri/tauri.conf.json` | The window and the installer |
| `tools/` | Puts together the files that go beside the program |

## Licence

[MIT](LICENSE).
