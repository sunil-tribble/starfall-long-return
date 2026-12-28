# STARFALL · English voices

Chapters 1, 2, 3 and 7 feature original synthetic performances produced with OpenAI Sound. Commander Vale gives the order to fire, Ivo Sen interrupts her from the docks and Captain Voss answers from the Serein ship. The same actors return to identify the wrecks in Chapter 7. The Choir's reports appear as text. The other films and campaign radio use subtitles for crew dialogue.

The film mixes include eleven lines at Bay Six, six at the relay, six at the refinery and five at the wrecks. The relay has a second version of line five for the salvage route. The performance stems and matching face controls are in `film/`. To print a new edit, run `uv run tools/foley/dialogue.py BAY_TAKES RELAY_TAKES REFINERY_TAKES WRECK_TAKES` from the client with the four private take folders. Number the WAVs in subtitle order, starting at `01.wav`. Leave out the Choir positions. Include `05-salvage.wav` alongside `05.wav` in the relay folder. The game and the offline mix use the same files and clock. The original takes are unnecessary for playback.

The personal briefing has a separate “Play with voice” control. The adjutants’ dialogue and memories are fictional.

This personal edition features Sunil as the Cairn Combine adjutant with his permission. His existing private Fish Audio S3 Pro voice performs the briefings, logs, reports and alerts. A portrait based on his photos anchors the Muse Video 2 performances. The briefing video includes its own audio. It contains no source photos, training clips, model credentials or synthesis client.

Vesh of the Serein Clade and Ilyr of the Oruun Fold share the script. Their performances use local pitch, resonance and timing effects on Sunil’s recordings. Vesh has a low growl and Ilyr speaks in layers. Speech drives the Serein jaw and the Oruun aperture in the rendered portraits.

## Archived dialogue

| Character | Voice direction and source |
| --- | --- |
| Flight Lead Sera Vale | A close, clipped American delivery, created from a written description using [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign). |
| Dockmaster Ivo Sen | A warm, weathered baritone using the Aiden preset in [Qwen3-TTS CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice). |
| Captain Nera Voss | A measured English delivery using a blend of the Emma, Lily and Kore voices in [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M). |

Qwen and Hexgrad released these models under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Production used the MLX Community [VoiceDesign](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit) and [CustomVoice](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit) conversions with [MLX Audio](https://github.com/Neywa-Labs/mlx-audio), plus the [Kokoro ONNX export and voice pack](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Model weights, voice packs and inference libraries stay outside the player.

The [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M#creative-commons-attribution) credits [Koniwa tnc](https://github.com/koniwa/koniwa) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)) and [SIWIS](https://datashare.ed.ac.uk/handle/10283/2353) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) as training sources.
