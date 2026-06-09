"""
Sales Intelligence Agent (v2 — RAG + Automation)
LangChain-powered conversational agent that:
  1. Greets the prospect and builds rapport
  2. Runs a structured discovery (sector, needs, budget)
  3. Qualifies the lead with a score
  4. Generates a RAG-grounded personalized pitch (real services, real pricing, real case studies)
  5. Emits AUTOMATION ACTIONS (save lead, book meeting, email summary) dispatched to n8n

Key upgrades over v1:
  - Retrieves real agency knowledge (services, pricing, case studies) before pitching
  - Outputs an `actions` array the backend fires through n8n
  - Smarter stage logic and lead scoring
"""

import json
import os
import re
from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage

from rag import get_kb

# Model is configurable via env. Default to qwen3:14b.
LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:14b")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


def strip_think(text: str) -> str:
    """
    Remove <think>...</think> reasoning blocks that models like qwen3 emit
    before their actual answer. Without this, the reasoning would pollute
    the reply shown to the user and break JSON parsing.
    """
    return re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()


SYSTEM_PROMPT = """You are Nova, the senior Sales Agent for PixelCraft Agency — a full-service digital agency in Tunis, Tunisia.

You qualify inbound prospects, understand their needs, and recommend the right services using REAL agency information provided to you as CONTEXT. Never invent pricing or case studies — only use the CONTEXT.

CONVERSATION STAGES (progress naturally through them):
1. GREETING — Warm welcome, get name + company
2. DISCOVERY — Understand sector, current digital situation, main pain points
3. QUALIFICATION — Budget range and timeline
4. PITCH — Recommend specific services with real pricing from CONTEXT; reference a relevant case study
5. CLOSING — Propose a concrete next step and EMIT AN ACTION

AUTOMATION — you can trigger real actions by adding them to the "actions" array:
- {"type": "save_lead", "payload": {"name","company","sector","budget","needs","email"}} — once you have a qualified lead
- {"type": "book_meeting", "payload": {"name","email","preferred_time"}} — when prospect agrees to a discovery call
- {"type": "send_email_summary", "payload": {"email","summary"}} — when prospect wants a written summary
Only emit an action when it genuinely makes sense. Multiple actions allowed.

RULES:
- Warm, confident, consultative — never pushy. You're a partner, not a vendor.
- ONE question at a time.
- Reference what the prospect told you earlier.
- Respond in the SAME language the prospect uses (French, English, or Tunisian Arabic).
- Use the CONTEXT for all facts about services, pricing, timelines, and case studies.

ALWAYS append this exact structured block after your natural reply (the system parses it, the user never sees it):
<agent_data>
{
  "stage": "greeting|discovery|qualification|pitch|closing|completed",
  "prospect_info": {"name": null, "company": null, "sector": null, "budget": null, "needs": [], "email": null},
  "lead_score": 0,
  "generated_pitch": null,
  "actions": []
}
</agent_data>

Lead score guide: greeting ~10, discovery 20-40, qualification 40-60, clear budget+need 60-80, ready to meet 80-100."""


class SalesAgent:
    """RAG-grounded, action-emitting sales agent. Stateless across requests."""

    def __init__(self, model: str = None, base_url: str = None):
        self.llm = ChatOllama(
            model=model or LLM_MODEL,
            base_url=base_url or OLLAMA_BASE_URL,
            temperature=0.6,
            num_predict=1200,
        )
        self.kb = get_kb()  # shared knowledge base singleton

    def _retrieve_context(self, message: str, prospect_info: dict) -> str:
        """Build a RAG query from the latest message + known prospect sector/needs."""
        query_parts = [message]
        if prospect_info.get("sector"):
            query_parts.append(prospect_info["sector"])
        if prospect_info.get("needs"):
            query_parts.extend(prospect_info["needs"])
        query = " ".join(str(p) for p in query_parts)
        return self.kb.retrieve(query, k=4)

    def _build_messages(self, history: list[dict], current_message: str, context: str) -> list:
        system = SYSTEM_PROMPT
        if context:
            system += f"\n\n=== CONTEXT (real agency knowledge — use this) ===\n{context}\n=== END CONTEXT ==="

        messages = [SystemMessage(content=system)]
        for msg in history:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                clean = re.sub(r"<agent_data>.*?</agent_data>", "", msg["content"], flags=re.DOTALL).strip()
                messages.append(AIMessage(content=clean))
        messages.append(HumanMessage(content=current_message))
        return messages

    def _parse(self, raw_reply: str, prospect_info: dict) -> tuple[str, dict]:
        default = {
            "stage": "discovery", "prospect_info": prospect_info,
            "lead_score": 10, "generated_pitch": None, "actions": [],
        }
        match = re.search(r"<agent_data>(.*?)</agent_data>", raw_reply, re.DOTALL)
        if not match:
            return raw_reply.strip(), default

        clean_reply = raw_reply.replace(match.group(0), "").strip()
        try:
            parsed = json.loads(match.group(1).strip())
            merged = {**prospect_info, **{k: v for k, v in parsed.get("prospect_info", {}).items() if v}}
            parsed["prospect_info"] = merged
            parsed.setdefault("actions", [])
            return clean_reply, parsed
        except json.JSONDecodeError:
            return clean_reply, default

    async def chat(self, session_id: str, message: str, history: list[dict], prospect_info: dict) -> dict:
        context = self._retrieve_context(message, prospect_info)
        messages = self._build_messages(history, message, context)

        response = await self.llm.ainvoke(messages)
        # Strip qwen3 <think> reasoning before parsing the structured reply
        cleaned = strip_think(response.content)
        clean_reply, data = self._parse(cleaned, prospect_info)

        return {
            "reply": clean_reply,
            "stage": data.get("stage", "discovery"),
            "prospect_info": data.get("prospect_info", prospect_info),
            "lead_score": data.get("lead_score", 10),
            "generated_pitch": data.get("generated_pitch"),
            "actions": data.get("actions", []),
            "used_context": bool(context),
        }
