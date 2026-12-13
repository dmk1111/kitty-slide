# Sound credits

All meow clips were trimmed and volume-normalised from recordings on Wikimedia Commons.
This is a private, non-distributed family build.

| Clip | Source file (commons.wikimedia.org/wiki/File:...) | Licence |
|---|---|---|
| meow01 | 2015-11-24.νιαούρισμα.Νιάου.noise reduced.flac | CC0 |
| meow02 | Meow of a Siamese cat - freemaster2.wav | CC0 |
| meow03, meow04 | Meow of a pleading cat.oga | Public domain |
| meow05 | Felis silvestris catus.ogg | CC BY-SA 2.5 |
| meow06 | Meow.ogg | CC BY-SA 3.0 |
| meow07–meow09 | Felis silvestris catus meows.ogg | CC BY-SA 3.0 |
| meow10 | Audio file of cat meowing.ogg | CC BY-SA 4.0 |
| meow11 | Meow domestic cat.ogg | GFDL |

Every clip is high-passed, spectrally denoised (ffmpeg `afftdn`) and gated so the background hiss between and under the meows is removed.

The level-complete jingle, pop and slide sounds are synthesised in code (src/audio.ts).
