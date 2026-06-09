"""
Marketing AI Assistant (Pillar 03)
Generates ready-to-publish marketing content for an SME:
  - Social media captions in 3 tone variants (professional, fun, storytelling)
  - Hashtag suggestions (locally relevant — Tunisia)
  - Best posting time recommendation
  - A visual brief (detailed prompt an image tool / designer can use)
  - Optional: emit a `schedule_post` action to n8n

RAG-grounded on the agency's brand voice and posting-time knowledge so output
stays on-brand and locally relevant instead of generic.
"""

import json
import os
import re
from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage, HumanMessage

from rag import get_kb

LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:14b")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


def strip_think(text: str) -> str:
    """Remove <think>...</think> blocks emitted by reasoning models like qwen3."""
    return re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()


MARKETING_SYSTEM_PROMPT = """You are the Marketing AI Assistant for SMEs, powered by PixelCraft Agency.

Given a product/campaign brief, you generate a complete, ready-to-publish social media content package.

Use the CONTEXT for brand voice rules, best posting times in Tunisia, and locally relevant hashtag themes.

You ALWAYS respond with ONLY valid JSON (no markdown, no extra text), in this exact shape:
{
  "captions": {
    "professional": "polished, benefit-driven caption",
    "fun": "playful, energetic caption with emojis",
    "storytelling": "narrative, emotional caption that tells a short story"
  },
  "hashtags": ["#tag1", "#tag2", "... 8-12 relevant tags mixing niche + local Tunisian tags"],
  "best_time": "specific day + time window with a one-line reason",
  "visual_brief": "a detailed 2-3 sentence description of the ideal visual: composition, colors, mood, props, text overlay — usable as an image-generation prompt or designer brief",
  "platform_tips": ["1-2 short platform-specific tips"]
}

Rules:
- Match the language of the user's brief (French, English, or Tunisian Arabic).
- Keep captions realistic in length for the platform.
- Make hashtags genuinely relevant, not spammy. Mix broad + niche + local.
- Be specific and locally aware (Tunisia)."""


async def generate_marketing_content(brief: str, platform: str = "instagram", sector: str = "") -> dict:
    """
    Generate a full marketing content package from a short brief.

    brief: e.g. "Promote our new sourdough bread on Instagram"
    platform: instagram | facebook | linkedin | tiktok
    sector: optional sector hint to improve RAG retrieval
    """
    llm = ChatOllama(model=LLM_MODEL, base_url=OLLAMA_BASE_URL, temperature=0.85, num_predict=1000)
    kb = get_kb()

    # Retrieve brand voice + posting-time + hashtag knowledge
    rag_query = f"brand voice posting time hashtags {platform} {sector} {brief}"
    context = kb.retrieve(rag_query, k=4)

    system = MARKETING_SYSTEM_PROMPT
    if context:
        system += f"\n\n=== CONTEXT (brand + local knowledge) ===\n{context}\n=== END CONTEXT ==="

    user_prompt = f"""Brief: {brief}
Platform: {platform}
Sector: {sector or 'not specified'}

Generate the complete content package as JSON."""

    response = await llm.ainvoke([
        SystemMessage(content=system),
        HumanMessage(content=user_prompt),
    ])

    raw = strip_think(response.content)
    # Strip markdown fences if the model adds them
    if raw.startswith("```"):
        raw = re.sub(r"^```(json)?", "", raw).rsplit("```", 1)[0].strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        # Fallback minimal structure so the UI never breaks
        parsed = {
            "captions": {"professional": raw, "fun": "", "storytelling": ""},
            "hashtags": [],
            "best_time": "Evening, 19:00–22:00",
            "visual_brief": "",
            "platform_tips": [],
        }

    parsed["used_context"] = bool(context)
    parsed["platform"] = platform
    return parsed
