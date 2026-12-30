#!/usr/bin/env bash
# Records narrator lines from public/lines.js in the game's own voice.
#   bash tools/record-voice.sh pam coffee   record these lines
#   bash tools/record-voice.sh              only measure the recordings again and rewrite voice-times.js
# The first run downloads the voice (about 350 MB) into .voice/, which is not committed.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd); v="$root/.voice"; mkdir -p "$v"
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg; }
if [ $# -gt 0 ]; then
  [ -x "$v/env/bin/python" ] || python3 -m venv "$v/env"
  "$v/env/bin/python" -c 'import kokoro_onnx, soundfile' 2>/dev/null || "$v/env/bin/pip" install -q kokoro-onnx==0.7.0 soundfile==0.14.0
  from=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
  for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "$v/$f" ] || { curl -fsSL --retry 3 -o "$v/$f.part" "$from/$f"; mv "$v/$f.part" "$v/$f"; }; done
  (cd "$v" && sha256sum -c --quiet "$root/tools/voice.sha256")
  "$v/env/bin/python" "$root/tools/record-voice.py" "$@"
else
  python3 "$root/tools/record-voice.py"
fi
