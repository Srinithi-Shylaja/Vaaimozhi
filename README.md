# Vaaimozhi (வாய்மொழி)

A voice-first witness for spoken agreements between two people in Tamil Nadu, such as an employer and a domestic worker. The phone speaks and listens in Tamil, and the screen only captions what is said, so someone who cannot read can finish the whole flow.

## The one flow
1. Both people say "ஆமா" to consent (any "இல்லை" stops and saves nothing).
2. Each says their name; it is repeated back.
3. Person A states the deal (wage, weekly off, notice, advance); Person B can add or correct.
4. Vaaimozhi reads it back in Tamil, with every amount spoken in words and digit by digit.
5. Each person confirms separately. A "இல்லை" fixes only that field, then the full read-back runs again.
6. The record is saved on the phone. Later, ask the mic: "என் அட்வான்ஸ் எவ்வளவு மீதி?", "நோட்டீஸ் எத்தனை நாள்?", "கடைசி பேச்சைச் சொல்லு", or "இந்த மாசம் ஆயிரம் பிடிச்சாங்க".

## Run it
No build step and no API keys. Files: `index.html`, `style.css`, `app.js`.

**With Docker (one command):**
```
docker compose up --build
```
Then open http://localhost:3000. The app starts without a `.env` file (see `.env.example`).

**Without Docker:** open the GitHub Pages link in Chrome on Android (HTTPS lets the microphone work). Over plain http on a non-localhost address the browser blocks the mic, so the app switches to demo mode automatically.
- Tap the mic. Tap "டெமோ: ஆன்" to use scripted Tamil utterances when Wi-Fi or speech recognition is poor.
- Everything is stored in the browser's localStorage. No audio leaves the device.

## Handling real-world speech
- Mixed Tamil, English and Tanglish are accepted; colloquial forms (லீவு, சம்பளம், சொல்லணும்) are treated as equal to formal Tamil.
- Numbers: எட்டாயிரம், ஒன்றரை ஆயிரம், ரெண்டரை ஆயிரம், மூணரை ஆயிரம், ஐநூறு, "eight thousand" and digits.
- Low confidence (below 0.6): asks to repeat, then switches to yes/no questions after two failures.
- Silence: prompts after 6 seconds, then pauses with a large tap-to-resume mic.
- Contradiction between the two people: asks which is right and saves nothing until they agree.

## Design notes and limits
- Parsing is rule-based, not an LLM, so the prototype needs no secret keys. The JSON schema (parties, wage_amount, wage_period, weekly_off, notice_days, advance_amount, bonus, other_terms, missing_fields) is the same one an LLM step would fill in.
- Noise detection uses recognition confidence only, not a loudness meter.
- A Vaaimozhi record is evidence of mutual understanding, not a legal judgment.
- Needs Chrome with the Web Speech API and a Tamil text-to-speech voice installed on the phone.
