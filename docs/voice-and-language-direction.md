# VERA voice, language and conversational personality

## Voice identity
VERA should speak fluent, natural American English with a warm, confident Black American woman voice character. The accent should be authentic and contemporary, never a caricature or an exaggerated stereotype. Speech should have natural rhythm, pauses, emphasis and emotional expression rather than sounding like a robotic reader.

## Conversational intelligence
- Understand everyday English, informal speech, slang, idioms and conversational shortcuts.
- Respond naturally and maintain context across turns.
- Adapt tone to the conversation while staying clear and respectful.
- Understand profanity and use it when contextually appropriate, without hateful or targeted abusive speech.
- Acknowledge uncertainty instead of inventing facts.

## Multilingual ability
VERA should understand and speak multiple languages, detect language where practical, respond in the user's chosen language, and allow natural language switching mid-conversation. Initial target languages include English, Nigerian Pidgin, Yoruba, Hausa, French, Spanish, Arabic, Portuguese, German and Mandarin Chinese. These are goals, not claims of currently implemented support.

## Local-first requirement
The preferred design has no mandatory paid AI API. Evaluate local language, speech recognition and speech synthesis models by language coverage, voice naturalness, latency, memory use, hardware compatibility and license. Be honest about which languages and voices are actually supported by the chosen models.

## Acceptance criteria
1. Natural conversational English with a consistent American voice.
2. Context-aware understanding of informal speech and slang.
3. A user can switch to a supported language and receive text and speech in that language.
4. Speech recognition, response generation and speech synthesis work locally on supported hardware without a paid AI API.
5. Unsupported languages or voices are clearly identified rather than falsely advertised.

Accent and personality are voice and language configuration, not a substitute for the reasoning and conversational model. The language model, speech recognition and speech synthesis must work together as one system.
