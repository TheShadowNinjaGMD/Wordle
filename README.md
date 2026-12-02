# Wordle

<!-- badges:begin -->
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Top language](https://img.shields.io/github/languages/top/TheShadowNinjaGMD/Wordle)
[![Stars](https://img.shields.io/github/stars/TheShadowNinjaGMD/Wordle?style=flat)](https://github.com/TheShadowNinjaGMD/Wordle/stargazers)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://theshadowninjagmd.github.io/Wordle/)
<!-- badges:end -->

> A Wordle-style 5-letter word guessing game with hints, hard mode, stats, share-to-clipboard and dark/high-contrast themes, playable unlimited times.

<!-- features:begin -->
## Key Features

- **Classic rules**: Guess a five-letter word in six tries, with correct handling of repeated letters.
- **On-screen keyboard**: Keys show the best result seen so far for each letter.
- **Endless play**: A fresh random word each round from a built-in list of 738 words.
- **Hints**: Up to three per round: two reveal a faint letter position, the third suggests a word that fits every clue.
- **Hard mode**: Revealed hints must be used in later guesses.
- **Statistics**: Games played, win rate, current and best streak, and a guess-distribution chart.
- **Share**: Copies an emoji grid of your result (with hints used) to the clipboard.
- **Themes and accessibility**: Dark mode (follows your system), high-contrast colours and reduced-motion support.
- **Helpful feedback**: Rejects short or unknown words with a message; tiles flip, shake and bounce.

### How to use

1. Type a five-letter word with the on-screen or physical keyboard and press Enter.
2. Green = right letter, right spot; yellow = right letter, wrong spot; grey = not in the word.
3. You have six guesses and three hints (lightbulb).

### Requirements

Runs entirely in the browser. It loads a word list from raw.githubusercontent.com to validate guesses and falls back to its built-in list if that is unavailable. Stats and the current game are kept in your browser's local storage.
<!-- features:end -->

## Tech Stack

- HTML, CSS, JavaScript

## Usage

Open the live version: **https://theshadowninjagmd.github.io/Wordle/**

To run it locally:

```bash
git clone https://github.com/TheShadowNinjaGMD/Wordle.git
cd Wordle
```

```bash
open index.html
```

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first to discuss what you would like to change.

<!-- license:begin -->
## License

Released under the [MIT License](LICENSE).
<!-- license:end -->

<!-- more-projects:begin -->
## Check Out My Other Projects

| Project | Type |
|---|---|
| [SwiftNote](https://github.com/TheShadowNinjaGMD/SwiftNote) | macOS app |
| [Timely.app](https://github.com/TheShadowNinjaGMD/Timely.app) | Web app |
| [cobra-chess](https://github.com/TheShadowNinjaGMD/cobra-chess) | Chess tool |
| [Focus-Shade](https://github.com/TheShadowNinjaGMD/Focus-Shade) | macOS app |
| [remindersmenubar](https://github.com/TheShadowNinjaGMD/remindersmenubar) | macOS app |
| [All projects](https://theshadowninjagmd.github.io/) | Portfolio |
<!-- more-projects:end -->
