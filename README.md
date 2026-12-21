# Chess PDF to PGN

> 🇧🇷 Leia em português: [LEIAME.md](LEIAME.md)

The window of [chess-pdf-pgn](https://github.com/tuliovianna-lab/chess-pdf-pgn), which turns a printed chess book in PDF into PGN, the format that chess programs open. Drop the books, press a button, and each one becomes a file with its games, variations and comments.

![The window, with five converted books](docs/images/done-en.png)

**This project is only the interface.** Reading the pages, checking the moves and writing the PGN is the work of the chess-pdf-pgn library, which comes from [crates.io](https://crates.io/crates/chess-pdf-pgn). A change that alters the PGN belongs there, and everybody who uses the library gets it.

## Install

Download `chess-pdf-to-pgn-setup.exe` from the [latest release](https://github.com/tuliovianna-lab/chess-pdf-pgn-desktop/releases/latest) and open it. It installs for your user only, without asking for the password of an administrator, and brings everything it needs: nothing is downloaded when it runs. To remove it, use Settings > Apps in Windows.

The installer is not signed, so Windows may show "Windows protected your PC" the first time. Click **More info** and then **Run anyway**.

## Use it

1. Drop PDFs or a folder on the window, or choose them with the buttons.
   ![The window when it opens](docs/images/start-en.png)

2. Correct the title and the author with the pencil, if you want. They go into the PGN.
3. Choose where the PGN goes: beside each PDF, or in a folder of yours.
4. Press **Convert**. You can stop, skip a book, or add more while it works.

   ![The window while it converts](docs/images/converting-en.png)

A book that does not work, because it has a password or is damaged, says why, and the next one goes on.

Each book that is ready tells how many places there are to check, page by page. No printed book comes out perfect. The same list is saved beside the PGN, in a file that ends in `.review.md`; it can be turned off in the settings.

A file that already exists is never replaced, because it may have corrections made by hand. The book appears as already converted, and **Convert again** writes `Book (2).pgn`.

Everything happens in your computer: books are not sent anywhere. Use books that you have the right to copy. The PGN has the text of the author, who still owns it.

With the keyboard, Ctrl+O chooses PDFs, Ctrl+Shift+O chooses a folder, and Tab goes through everything.

## What to expect

- **Speed.** A book of 300 pages takes from one to two minutes with a graphics card of any brand. Without one, 3 to 5 seconds for each page.
- **Books of games and openings come out best.** Books of exercises, with a diagram and its solution, may come out with few games or none.
- **Languages.** It was tested with books in English, with figurines (♘f3) or English letters (Nf3). The letters of other languages do not work yet, and Russian does not either.
- **Windows 10 or 11, 64 bits.** On Linux and Mac, use the [command line program](https://github.com/tuliovianna-lab/chess-pdf-pgn).

## Build it

You need Windows, [Rust](https://rustup.rs), [Node.js](https://nodejs.org) and the C++ tools of Visual Studio.

```
npm install
npm run tauri dev
```

`npm run tauri build` makes the installer, in `target/release/bundle/nsis/`.

Both first run `npm run resources`, which puts in `src-tauri/resources/` what goes beside the program: the model that reads the text (31 MB, downloaded once from Hugging Face), `DirectML.dll` and the libraries of Visual C++. The app that people install brings everything and has no code that uses the network.

`npm run licences` writes `THIRD_PARTY_NOTICES.md` again, and refuses a library whose licence is not permissive. Run it after changing a dependency. After changing `assets/icon.svg`, `npx tauri icon assets/icon.svg` makes the icons; only the four in `src-tauri/icons/` are used.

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
| `tools/resources/` | Puts together the files that go beside the program |
| `tools/licences/` | Checks the licences and writes `THIRD_PARTY_NOTICES.md` |
| `assets/icon.svg` | The drawing of the icon |
| `.github/workflows/` | What GitHub checks at every change, and the build of the installer |
| `docs/images/` | The images of this page, with invented books |

## Licence

[MIT](LICENSE). The libraries inside the program have their own licences: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
