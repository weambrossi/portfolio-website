"""A browser-driven check of the voice path in the hero (spec §13, behavior 6).

  npm run dev -- --port 5199          # the dev server holds the key (from .env.local); the browser must not
  python3 voice/test_browser.py      # or under pytest; about twenty seconds: three billed calls, ~$0.005

Adapted from the course's examples/voice-loop/test_browser.py. Chromium plays a
course clip as its microphone; the test presses the mic button, records, presses again, waits for the answer, and then checks
what the browser was allowed to see. The last three assertions are the point. Whether the answer is
honest about the question is a person's judgment, recorded in voice/CHECKS.md.
"""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = os.environ.get("VOICE_URL", "http://localhost:5199")
CLIP = Path(__file__).parent / "clips" / "course" / "clip-02.wav"   # "Have you ever deployed anything with Kubernetes? ..."


def test_voice_in_the_hero_answers_and_the_key_never_reaches_the_browser():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not os.environ.get("HEADED"), args=[
            "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
            f"--use-file-for-fake-audio-capture={CLIP.resolve()}%noloop"])
        page = browser.new_page()
        requests = []
        page.on("request", lambda r: requests.append((r.url, r.headers.get("authorization"))))

        replies = []

        def record(route):                                              # pass the call through untouched; keep a copy of the reply
            r = route.fetch(timeout=120_000)
            replies.append(r.json())
            route.fulfill(response=r)

        page.route("**/api/voice", record)
        page.goto(URL)
        assert "sk-or" not in page.content()
        page.click("#voice-mic")
        page.wait_for_timeout(9_500)                                    # the clip is 8.1 seconds long
        page.click("#voice-mic")
        page.wait_for_function(
            "[...document.querySelectorAll('.hero-chat-answer')].some(e => !e.textContent.includes('Thinking'))",
            timeout=120_000)
        body = replies[0]
        question = page.inner_text(".hero-chat-question")
        answer = page.inner_text(".hero-chat-answer")
        browser.close()

    print("\n" + json.dumps({k: body.get(k) for k in ("transcript", "answer", "cost", "seconds", "models", "tts_error")}, indent=1))
    assert "kubernetes" in question.lower(), question                  # the transcript is shown as the question
    assert len(answer) > 20 and answer == body["answer"], answer        # an answer came back, the same text that was spoken
    assert body["tts_error"] is None and body["audio_b64"], body.get("tts_error")   # and audio came back
    assert all(auth is None for _, auth in requests)                   # no Authorization header left the browser
    assert all("openrouter" not in url for url, _ in requests)          # the browser never called the provider
    assert any(url.endswith("/api/voice") for url, _ in requests)       # it called our server


if __name__ == "__main__":
    test_voice_in_the_hero_answers_and_the_key_never_reaches_the_browser()
    print("browser check: all assertions passed")
