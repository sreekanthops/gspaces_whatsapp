"""
Lead management routes.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from typing import Optional, List
from sqlalchemy.orm import Session

from app.database import get_db
from app import crud
from app.schemas import (
    LeadOut, LeadSummary, LeadCreate, LeadUpdate,
    SendMessageRequest, LogCallRequest, DashboardStats,
)
from app.models import MessageDirection
from app import whatsapp as wa
from app.llm_service import analyse_conversation, quick_reply_suggestion

router = APIRouter(prefix="/leads", tags=["leads"])


# ── Dashboard stats ────────────────────────────────────────────────────────────

@router.get("/stats", response_model=DashboardStats)
def get_stats(db: Session = Depends(get_db)):
    return crud.dashboard_stats(db)


# ── List leads ────────────────────────────────────────────────────────────────

@router.get("", response_model=List[LeadSummary])
def list_leads(
    status: Optional[str] = Query(None),
    unresponded: Optional[bool] = Query(None),
    missed_calls: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    leads = crud.get_leads(db, status=status, unresponded=unresponded,
                           missed_calls=missed_calls, search=search,
                           skip=skip, limit=limit)
    result = []
    for lead in leads:
        d = LeadSummary.model_validate(lead)
        d.message_count = len(lead.messages)
        d.scheduled_event_count = len(lead.scheduled_events)
        result.append(d)
    return result


# ── Create lead manually ──────────────────────────────────────────────────────

@router.post("", response_model=LeadOut, status_code=201)
def create_lead(data: LeadCreate, db: Session = Depends(get_db)):
    existing = crud.get_lead_by_phone(db, data.phone)
    if existing:
        raise HTTPException(status_code=409, detail="Lead with this phone already exists")
    return crud.create_lead(db, data)


# ── Get single lead ───────────────────────────────────────────────────────────

@router.get("/{lead_id}", response_model=LeadOut)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


# ── Update lead ───────────────────────────────────────────────────────────────

@router.patch("/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: int, data: LeadUpdate, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return crud.update_lead(db, lead, data)


# ── Re-run LLM analysis ────────────────────────────────────────────────────────

@router.post("/{lead_id}/analyse")
async def analyse_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    messages = crud.get_messages(db, lead_id)
    analysis = await analyse_conversation(messages)
    crud.apply_llm_analysis(db, lead, analysis)
    return {"status": "ok", "analysis": analysis}


# ── Suggest reply ─────────────────────────────────────────────────────────────

@router.post("/{lead_id}/suggest-reply")
async def suggest_reply(lead_id: int, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    messages = crud.get_messages(db, lead_id)
    suggestion = await quick_reply_suggestion(messages)
    return {"suggestion": suggestion}


# ── Send WhatsApp message ─────────────────────────────────────────────────────

@router.post("/send-message")
async def send_message(data: SendMessageRequest, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, data.lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    await wa.send_text_message(lead.phone, data.message)
    crud.add_message(db, lead, direction=MessageDirection.outbound, content=data.message)
    return {"status": "sent"}


# ── Log call ──────────────────────────────────────────────────────────────────

@router.post("/log-call")
def log_call(data: LogCallRequest, db: Session = Depends(get_db)):
    lead = crud.get_lead(db, data.lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    call = crud.log_call(db, data.lead_id, data.connected, data.notes)
    return {"status": "logged", "call_id": call.id}


# ── Mark scheduled event done ─────────────────────────────────────────────────

@router.patch("/{lead_id}/events/{event_id}/done")
def mark_event_done(lead_id: int, event_id: int, db: Session = Depends(get_db)):
    from app.models import ScheduledEvent
    event = db.query(ScheduledEvent).filter(
        ScheduledEvent.id == event_id,
        ScheduledEvent.lead_id == lead_id,
    ).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event.is_done = True
    db.commit()
    return {"status": "done"}
