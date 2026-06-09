"""
Analytics Insights Generator
Takes a KPI snapshot from the dashboard and generates:
  - Auto-detected insights (patterns, trends)
  - Actionable recommendations
  - Urgent alerts (churn risk, revenue drops, etc.)
"""

import json
import os
import re
from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage, HumanMessage

LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:14b")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


def strip_think(text: str) -> str:
    """Remove <think>...</think> blocks emitted by reasoning models like qwen3."""
    return re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()

INSIGHTS_SYSTEM_PROMPT = """You are an expert business analyst AI for PixelCraft Agency, a digital agency in Tunis.

You receive a JSON snapshot of current business KPIs and you generate:
1. INSIGHTS: patterns and observations in the data (what is happening)
2. RECOMMENDATIONS: specific actions the agency should take
3. ALERTS: urgent issues requiring immediate attention

Rules:
- Be specific — reference actual numbers from the data
- Prioritize revenue impact and client retention
- Be concise — each item max 1-2 sentences
- Always respond ONLY with valid JSON, no extra text

Response format (strict JSON):
{
  "insights": [
    "string insight 1",
    "string insight 2",
    "string insight 3"
  ],
  "recommendations": [
    "string recommendation 1",
    "string recommendation 2",
    "string recommendation 3"
  ],
  "alerts": [
    "string alert 1"
  ]
}"""


async def generate_insights(kpis: dict) -> dict:
    """
    Generate AI insights from KPI data.
    
    kpis dict expected to contain:
      - monthly_revenue: current month revenue
      - prev_month_revenue: previous month revenue
      - active_clients: count of active clients
      - churned_clients: count of churned clients
      - leads_this_month: new leads
      - conversion_rate: lead to client conversion %
      - top_service: highest revenue service
      - at_risk_clients: clients with 30+ days no contact
      - total_projects: active project count
      - avg_project_value: average project value
    """
    llm = ChatOllama(
        model=LLM_MODEL,
        base_url=OLLAMA_BASE_URL,
        temperature=0.3,   # Lower temp for consistent analytical output
        num_predict=200,
    )

    # Format KPIs into a clear prompt
    kpi_summary = json.dumps(kpis, indent=2, ensure_ascii=False)
    
    prompt = f"""Here is the current KPI snapshot for PixelCraft Agency:

{kpi_summary}

Generate insights, recommendations, and alerts based on this data."""

    messages = [
        SystemMessage(content=INSIGHTS_SYSTEM_PROMPT),
        HumanMessage(content=prompt),
    ]

    response = await llm.ainvoke(messages)
    raw = strip_think(response.content)

    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    try:
        parsed = json.loads(raw)
        return {
            "insights": parsed.get("insights", []),
            "recommendations": parsed.get("recommendations", []),
            "alerts": parsed.get("alerts", []),
        }
    except json.JSONDecodeError:
        # Fallback: return raw as single insight
        return {
            "insights": [raw],
            "recommendations": ["Review your KPI data manually for actionable steps."],
            "alerts": [],
        }
