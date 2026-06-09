"""
Automation Dispatcher
The agents don't call external systems directly. Instead they emit structured
ACTIONS (e.g. book_meeting, send_email_summary, schedule_post). This module
translates those actions into n8n webhook calls.

This keeps the LLM decoupled from integrations: swap n8n for Zapier/Make/custom
without touching agent logic. n8n then handles the real-world side effects
(sending email, posting to social media, writing to a calendar, CRM updates).
"""

import os
import httpx

# Base URL of the running n8n instance. Each workflow exposes a webhook path.
N8N_BASE_URL = os.getenv("N8N_BASE_URL", "http://localhost:5678")

# Map logical action names → n8n webhook paths
WEBHOOK_PATHS = {
    "save_lead": "/webhook/lead-capture",
    "book_meeting": "/webhook/book-meeting",
    "send_email_summary": "/webhook/email-summary",
    "schedule_post": "/webhook/social-post",
    "notify_team": "/webhook/team-notify",
}


async def dispatch_action(action: str, payload: dict) -> dict:
    """
    Fire an n8n webhook for a given action.
    Returns a result dict the agent layer can report back to the UI.
    Fails gracefully (demo continues even if n8n is offline).
    """
    path = WEBHOOK_PATHS.get(action)
    if not path:
        return {"action": action, "status": "unknown_action", "ok": False}

    url = f"{N8N_BASE_URL}{path}"
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(url, json=payload)
            return {
                "action": action,
                "status": "dispatched",
                "ok": resp.status_code < 400,
                "http_status": resp.status_code,
            }
    except (httpx.ConnectError, httpx.TimeoutException):
        # n8n not running — log intent so the demo still shows the action
        print(f"⚠️ n8n unreachable, simulated action '{action}' with payload: {payload}")
        return {"action": action, "status": "simulated", "ok": True, "note": "n8n offline — action logged only"}
    except Exception as e:
        return {"action": action, "status": "error", "ok": False, "error": str(e)}


async def dispatch_all(actions: list[dict]) -> list[dict]:
    """
    Dispatch a list of actions emitted by an agent.
    Each action: {"type": "book_meeting", "payload": {...}}
    """
    results = []
    for act in actions or []:
        action_type = act.get("type")
        payload = act.get("payload", {})
        if action_type:
            result = await dispatch_action(action_type, payload)
            results.append(result)
    return results
