# Sound credits

All meow clips are trimmed, denoised and volume-normalised excerpts of recordings from Wikimedia Commons. The modified clips keep the licence of their source; the CC BY-SA ones are shared under the same CC BY-SA version.

| Clip | Source file (commons.wikimedia.org/wiki/File:...) | Author | Licence |
|---|---|---|---|
| meow01 | 2015-11-24.νιαούρισμα.Νιάου.noise reduced.flac | Wikimedia Commons contributor | CC0 |
| meow02 | Meow of a Siamese cat - freemaster2.wav | freemaster2 | CC0 |
| meow03, meow04 | Meow of a pleading cat.oga | Heismark | Public domain |
| meow05 | Meow.ogg | Dcrosby (English Wikipedia) | CC BY-SA 3.0 |
| meow06–meow08 | Felis silvestris catus meows.ogg | Tobias Puderer | CC BY-SA 3.0 |
| meow09 | Meow domestic cat.ogg | Smser | GFDL |

Every clip is high-passed, spectrally denoised (ffmpeg `afftdn`) and gated so the background hiss between and under the meows is removed.

The level-complete jingle, pop and slide sounds are synthesised in code (src/audio.ts).
