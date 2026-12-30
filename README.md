# Test Chamber Theory

An open-world office comedy in a 3D lab, played in the browser by touch, mouse or keyboard: https://test-chamber-theory.onrender.com

The whole game is in `public/`. It is plain HTML and JavaScript with no build step, so the live site serves that folder as it is.

## Asking DeepSeek for a change

1. [Open an issue](../../issues/new) and start its text with `/oc`, for example: `/oc Add a vending machine to the cafeteria. It sells one thing: regret.`
2. DeepSeek does the work here on GitHub, in OpenCode. Nothing is written on your computer. An eyes emoji on the issue means it started, and the result comes as a comment, usually with a pull request.
3. To correct it, comment on that pull request, again starting with `/oc`.
4. Ask Claude in the project to review the pull request. The change goes live only after it is merged.

Only the owner of the repository can start DeepSeek, and only the owner's words are passed on to it. It works without the right to change anything here, so a pull request is the most it can do.

It needs a repository secret named `DEEPSEEK_API_KEY`. The model is set in `.github/deepseek/work.sh`, and what DeepSeek knows about the project is in `AGENTS.md`.

## On your own computer

To play it: `cd public`, then `python3 -m http.server 8000`, then open http://localhost:8000.

To check it: `npm ci --prefix tools`, then `node tools/check.mjs`.

To record narrator lines: `bash tools/record-voice.sh id1 id2`.

Uses [three.js](https://threejs.org) (MIT License). The narrator is the `am_santa` voice of [Kokoro](https://github.com/thewh1teagle/kokoro-onnx).
