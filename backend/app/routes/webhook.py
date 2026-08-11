"""
WhatsApp Cloud API Webhook — receives inbound messages from Meta.
"""
import os
import logging
from fastapi import APIRouter, Request, Query, HTTPException, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app import crud, whatsapp as wa
from app.models import MessageDirection
from app.llm_service import analyse_conversation

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/webhook", tags=["webhook"])

VERIFY_TOKEN = os.getenv("WA_VERIFY_TOKEN", "my_verify_token_123")


# ── Meta webhook verification (GET) ─────────────────────────────────────────

@router.get("")
async def verify_webhook(
    hub_mode: str = Query(None, alias="hub.mode"),
    hub_token: str = Query(None, alias="hub.verify_token"),
    hub_challenge: str = Query(None, alias="hub.challenge"),
):
    if hub_mode == "subscribe" and hub_token == VERIFY_TOKEN:
        return int(hub_challenge)
    raise HTTPException(status_code=403, detail="Forbidden")


# ── Inbound message handler (POST) ───────────────────────────────────────────

@router.post("")
async def receive_webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.json()

    try:
        entries = body.get("entry", [])
        for entry in entries:
            for change in entry.get("changes", []):
                value = change.get("value", {})
                contacts = value.get("contacts", [])
                messages = value.get("messages", [])

                for msg in messages:
                    from_phone = msg.get("from", "")
                    wa_msg_id = msg.get("id", "")
                    msg_type = msg.get("type", "text")
                    content = wa.extract_message_text(msg)

                    # Resolve name from contacts
                    name = None
                    for c in contacts:
                        if c.get("wa_id") == from_phone:
                            name = c.get("profile", {}).get("name")
                            break

                    lead = crud.get_or_create_lead(db, phone=from_phone, name=name)
                    crud.add_message(
                        db, lead,
                        direction=MessageDirection.inbound,
                        content=content,
                        wa_message_id=wa_msg_id,
                        media_type=msg_type,
                    )

                    # Mark read on WhatsApp
                    await wa.mark_message_read(wa_msg_id)

                    # Run LLM analysis in background (fire-and-forget)
                    await _run_analysis(db, lead)

    except Exception as exc:
        logger.exception("Webhook processing error: %s", exc)

    return {"status": "ok"}


async def _run_analysis(db: Session, lead) -> None:
    try:
        messages = crud.get_messages(db, lead.id)
        analysis = await analyse_conversation(messages)
        if analysis:
            crud.apply_llm_analysis(db, lead, analysis)
    except Exception as exc:
        logger.warning("LLM analysis failed for lead %s: %s", lead.id, exc)
