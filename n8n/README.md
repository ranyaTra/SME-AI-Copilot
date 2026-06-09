# n8n Automation Workflows

These workflows turn the AI agents' decisions into real-world actions: sending emails, posting to social media, booking meetings, and notifying your team.

## Architecture

```
LLM Service (Python)          n8n
  agent emits action  ──POST──▶  /webhook/lead-capture   ──▶ email + Slack
  marketing schedule  ──POST──▶  /webhook/social-post    ──▶ Instagram/Facebook
  send summary        ──POST──▶  /webhook/email-summary  ──▶ email
  book meeting        ──POST──▶  /webhook/book-meeting    ──▶ Google Calendar
```

The Python `automation/dispatcher.py` maps each action to one of these webhook paths.

## Running n8n

### Option A — Docker (recommended)
```bash
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n
```

### Option B — npm
```bash
npx n8n
```

n8n opens at `http://localhost:5678`.

## Importing the workflows

1. Open n8n at `http://localhost:5678`
2. Click the **menu (⋮) → Import from File**
3. Import each JSON from `n8n/workflows/`:
   - `lead-capture.json`
   - `social-post.json`
   - `email-meeting.json`
4. **Activate** each workflow (toggle top-right) so the webhooks go live.

## Configuring credentials

Each workflow uses nodes that need credentials. In n8n → **Credentials**:

| Node | Credential needed |
|------|-------------------|
| Send Email | SMTP (e.g. Gmail, Brevo) |
| Notify Slack | Slack OAuth or webhook |
| Post to Instagram/Facebook | Meta Graph API token (set `IG_BUSINESS_ID`, `FB_PAGE_ID` env vars) |
| Create Calendar Event | Google Calendar OAuth |

> 💡 **For the hackathon demo:** you don't need all credentials wired. If n8n is offline or a credential is missing, the dispatcher logs the action as `simulated` and the demo keeps working — you can show the workflow firing in the n8n execution log.

## Testing a webhook manually

```bash
curl -X POST http://localhost:5678/webhook/lead-capture \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Lead","company":"Demo Co","sector":"e-commerce","budget":"2000 TND","needs":"website","email":"test@example.com"}'
```

You should see the execution appear in n8n's **Executions** tab.

## Environment variables (set in the LLM service)

```
N8N_BASE_URL=http://localhost:5678
```
