"""
LLM Microservice (v2) — Smart Business Suite
FastAPI app exposing AI endpoints for all three pillars + automation:

  POST /agent/chat        — Sales Intelligence Agent (RAG + actions)
  POST /insights          — AI-generated KPI insights (Pillar 01)
  POST /marketing/generate — Marketing AI Assistant (Pillar 03)
  POST /automation/dispatch — Manually fire an n8n action
  GET  /rag/search        — Debug: inspect RAG retrieval
  GET  /health
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn

from agent import SalesAgent
from insights import generate_insights
from marketing import generate_marketing_content
from automation import dispatch_all, dispatch_action
from rag import get_kb

app = FastAPI(title="Smart Business Suite — LLM Service", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Warm singletons at startup (builds vector store, loads agent)
sales_agent = SalesAgent()


# ─────────────────────────────────────────────
# MODELS
# ─────────────────────────────────────────────
class ChatRequest(BaseModel):
    session_id: str
    message: str
    history: list[dict] = []
    prospect_info: Optional[dict] = {}


class ChatResponse(BaseModel):
    reply: str
    stage: str
    prospect_info: dict
    lead_score: int
    generated_pitch: Optional[str] = None
    actions: list[dict] = []
    action_results: list[dict] = []
    used_context: bool = False


class InsightsRequest(BaseModel):
    kpis: dict


class MarketingRequest(BaseModel):
    brief: str
    platform: str = "instagram"
    sector: str = ""
    auto_schedule: bool = False  # if true, emit a schedule_post action


class ActionRequest(BaseModel):
    action: str
    payload: dict = {}


# ─────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────
@app.get("/health")
def health():
    import os
    return {"status": "ok", "model": os.getenv("LLM_MODEL", "qwen3:14b"), "version": "2.0.0"}


@app.post("/agent/chat", response_model=ChatResponse)
async def agent_chat(req: ChatRequest):
    """Sales agent turn. Emits actions, then dispatches them through n8n."""
    try:
        result = await sales_agent.chat(req.session_id, req.message, req.history, req.prospect_info or {})
        # Fire any automation actions the agent decided on
        action_results = await dispatch_all(result.get("actions", []))
        result["action_results"] = action_results
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


@app.post("/insights")
async def insights(req: InsightsRequest):
    try:
        return await generate_insights(req.kpis)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Insights error: {str(e)}")


@app.post("/marketing/generate")
async def marketing(req: MarketingRequest):
    """Marketing AI Assistant — generate a content package, optionally schedule it."""
    try:
        content = await generate_marketing_content(req.brief, req.platform, req.sector)
        # Optionally push to n8n social scheduler
        if req.auto_schedule:
            schedule_result = await dispatch_action("schedule_post", {
                "platform": req.platform,
                "caption": content.get("captions", {}).get("professional", ""),
                "hashtags": content.get("hashtags", []),
                "best_time": content.get("best_time", ""),
            })
            content["schedule_result"] = schedule_result
        return content
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Marketing error: {str(e)}")


@app.post("/automation/dispatch")
async def automation(req: ActionRequest):
    """Manually fire a single n8n action (used by frontend buttons)."""
    return await dispatch_action(req.action, req.payload)


@app.get("/rag/search")
async def rag_search(q: str, k: int = 4):
    """Debug endpoint — see what the RAG retriever returns for a query."""
    context = get_kb().retrieve(q, k=k)
    return {"query": q, "context": context, "found": bool(context)}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
