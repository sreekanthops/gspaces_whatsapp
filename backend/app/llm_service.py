"""
LLM service — powered by OpenAI.
Provides: chat summary, intent/sentiment extraction, schedule extraction.
"""
import os
import json
import re
from typing import Optional
from openai import AsyncOpenAI

client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")


def _build_conversation(messages) -> str:
    lines = []
    for m in messages:
        role = "You" if m.direction.value == "outbound" else "Lead"
        lines.append(f"{role}: {m.content}")
    return "\n".join(lines)


async def analyse_conversation(messages) -> dict:
    """
    Returns dict with keys:
      summary, intent, sentiment, next_action, scheduled_events
    """
    if not messages:
        return {}

    conversation = _build_conversation(messages)

    system_prompt = """You are a CRM assistant for a business that runs Meta Ads and gets leads via WhatsApp.
Analyse the conversation and return ONLY a JSON object with these exact keys:

{
  "summary": "2-3 sentence plain summary of what the lead wants and current state",
  "intent": "short phrase: product/service they are interested in",
  "sentiment": "positive | neutral | negative",
  "next_action": "one clear sentence describing the best next step for the sales rep",
  "scheduled_events": [
    {
      "title": "event title",
      "event_datetime": "ISO 8601 datetime or null if only vague time given",
      "raw_text": "exact text from chat that mentions this schedule"
    }
  ]
}

Rules:
- scheduled_events should capture any mentioned meetings, callbacks, demos, follow-ups with a time.
- Keep summary factual, avoid assumptions.
- Return ONLY the JSON object, no markdown, no explanation."""

    response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Conversation:\n{conversation}"},
        ],
        temperature=0.2,
        max_tokens=600,
    )

    raw = response.choices[0].message.content.strip()
    # Strip markdown code fences if model wraps output
    raw = re.sub(r"^```[a-z]*\n?", "", raw)
    raw = re.sub(r"\n?```$", "", raw)

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"summary": raw, "intent": None, "sentiment": None,
                "next_action": None, "scheduled_events": []}


async def quick_reply_suggestion(messages, user_input: Optional[str] = None) -> str:
    """Suggest a short WhatsApp reply for the sales rep."""
    conversation = _build_conversation(messages)

    user_context = f"\nSales rep draft: {user_input}" if user_input else ""

    response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system",
             "content": "You are a helpful sales assistant. Suggest a concise, friendly WhatsApp reply (max 3 sentences) to continue the conversation and move the lead closer to a decision."},
            {"role": "user",
             "content": f"Conversation so far:\n{conversation}{user_context}\n\nSuggest a reply:"},
        ],
        temperature=0.4,
        max_tokens=200,
    )
    return response.choices[0].message.content.strip()
