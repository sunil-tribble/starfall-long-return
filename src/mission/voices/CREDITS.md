# STARFALL · English voices

The 24 campaign chapters and four act endings feature original synthetic performances produced with OpenAI Sound. The cast includes Commander Sera Vale, Ivo Sen, Captain Nera Voss, Ana and the Open Hand. The Choir’s three reports appear as text. Adjutant briefings use a separate cast.

The game and the offline film printer use the same recorded performances and shot clock. The performances have been edited and mixed for Starfall. Each recording drives four channels of mechanical facial movement. Choices can change the speaker and their words. The rescue film has its own continuous edit, so an actor can finish a line across a camera cut.

To print the film stems, run `uv run tools/foley/dialogue.py TAKES` from the client. Name each private WAV after its shot in the board, with `-alt` for a changed line. For the rescue, use `rescue-N.wav` with the one-based caption number. Omit the two knock captions and the Choir reports. No private recordings or generation services are needed for playback.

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
