# Recording your two clips

The course requires two clips of **your own voice**, 5–10 seconds each, with `expected.json`
written by you **before** any model hears them.

## 1. Record (Voice Memos or QuickTime, a quiet room)

- **ethan-01** (the profile can answer):
  > Where did Ethan Ambrossi intern in the summer of 2026, and what did he build with TrayPal?
- **ethan-02** (the profile can't answer):
  > What grade did Ethan Ambrossi get in CPSC 415, and has he ever used Kubernetes?

Say "CPSC 415" as "C-P-S-C four-fifteen". Whether the transcriber writes "415" is part of the test.
Save as `voice/clips/ethan-01.m4a` and `voice/clips/ethan-02.m4a`.

## 2. Convert to WAV (no header to lie about the length)

```bash
afconvert -f WAVE -d LEI16@16000 -c 1 voice/clips/ethan-01.m4a voice/clips/ethan-01.wav
afconvert -f WAVE -d LEI16@16000 -c 1 voice/clips/ethan-02.m4a voice/clips/ethan-02.wav
```

## 3. Write expected.json yourself, before transcribing

`expected.draft.json` has the script above. If you said anything differently, fix the `text`, then
rename it yourself:

```bash
mv voice/clips/expected.draft.json voice/clips/expected.json
```

The repo's guard hook blocks the agent from editing `expected.json`, so this step is yours.
