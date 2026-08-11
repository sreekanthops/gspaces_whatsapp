"""
CRUD helpers — keep all DB logic here, routes stay thin.
"""
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session, selectinload

from app.models import Lead, LeadStatus, Message, MessageDirection, ScheduledEvent, CallLog
from app.schemas import LeadCreate, LeadUpdate


# ── Lead ──────────────────────────────────────────────────────────────────────

def get_lead(db: Session, lead_id: int) -> Optional[Lead]:
    return (
        db.query(Lead)
        .options(selectinload(Lead.messages), selectinload(Lead.scheduled_events))
        .filter(Lead.id == lead_id)
        .first()
    )


def get_lead_by_phone(db: Session, phone: str) -> Optional[Lead]:
    return db.query(Lead).filter(Lead.phone == phone).first()


def get_leads(
    db: Session,
    status: Optional[str] = None,
    unresponded: Optional[bool] = None,
    missed_calls: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[Lead]:
    q = db.query(Lead).options(selectinload(Lead.messages),
                                selectinload(Lead.scheduled_events))
    if status:
        q = q.filter(Lead.status == status)
    if unresponded is True:
        q = q.filter(Lead.is_unresponded == True)   # noqa: E712
    if missed_calls is True:
        q = q.filter(Lead.is_call_missed == True)   # noqa: E712
    if search:
        pattern = f"%{search}%"
        q = q.filter(
            (Lead.name.ilike(pattern)) | (Lead.phone.ilike(pattern))
        )
    return q.order_by(Lead.last_message_at.desc().nullslast()).offset(skip).limit(limit).all()


def create_lead(db: Session, data: LeadCreate) -> Lead:
    lead = Lead(**data.model_dump())
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


def get_or_create_lead(db: Session, phone: str, name: Optional[str] = None,
                        ad_campaign: Optional[str] = None) -> Lead:
    lead = get_lead_by_phone(db, phone)
    if not lead:
        lead = Lead(phone=phone, name=name, ad_campaign=ad_campaign)
        db.add(lead)
        db.commit()
        db.refresh(lead)
    return lead


def update_lead(db: Session, lead: Lead, data: LeadUpdate) -> Lead:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(lead, field, value)
    lead.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(lead)
    return lead


def apply_llm_analysis(db: Session, lead: Lead, analysis: dict) -> None:
    lead.summary = analysis.get("summary")
    lead.intent = analysis.get("intent")
    lead.sentiment = analysis.get("sentiment")
    lead.next_action = analysis.get("next_action")
    lead.updated_at = datetime.now(timezone.utc)

    # Upsert scheduled events from LLM
    for ev in analysis.get("scheduled_events", []):
        title = ev.get("title", "")
        raw = ev.get("raw_text", "")
        dt_str = ev.get("event_datetime")
        event_dt = None
        if dt_str:
            try:
                event_dt = datetime.fromisoformat(dt_str)
            except ValueError:
                pass
        existing = (
            db.query(ScheduledEvent)
            .filter(ScheduledEvent.lead_id == lead.id,
                    ScheduledEvent.title == title)
            .first()
        )
        if not existing:
            db.add(ScheduledEvent(lead_id=lead.id, title=title,
                                  event_datetime=event_dt, raw_text=raw))
    db.commit()


# ── Messages ─────────────────────────────────────────────────────────────────

def add_message(
    db: Session,
    lead: Lead,
    direction: MessageDirection,
    content: str,
    wa_message_id: Optional[str] = None,
    media_type: str = "text",
) -> Message:
    msg = Message(
        lead_id=lead.id,
        wa_message_id=wa_message_id,
        direction=direction,
        content=content,
        media_type=media_type,
        timestamp=datetime.now(timezone.utc),
    )
    db.add(msg)

    now = datetime.now(timezone.utc)
    if direction == MessageDirection.inbound:
        lead.last_message_at = now
        lead.is_unresponded = True           # we need to respond
    else:
        lead.last_outbound_at = now
        lead.is_unresponded = False          # we replied

    lead.updated_at = now
    db.commit()
    db.refresh(msg)
    return msg


def get_messages(db: Session, lead_id: int) -> List[Message]:
    return (
        db.query(Message)
        .filter(Message.lead_id == lead_id)
        .order_by(Message.timestamp)
        .all()
    )


# ── Call Logs ─────────────────────────────────────────────────────────────────

def log_call(db: Session, lead_id: int, connected: bool, notes: Optional[str] = None) -> CallLog:
    now = datetime.now(timezone.utc)
    call = CallLog(lead_id=lead_id, connected=connected, notes=notes, attempted_at=now)
    db.add(call)

    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if lead:
        lead.last_call_attempted_at = now
        lead.call_connected = connected
        lead.is_call_missed = not connected
        lead.updated_at = now
    db.commit()
    return call


# ── Stats ─────────────────────────────────────────────────────────────────────

def dashboard_stats(db: Session) -> dict:
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    tomorrow = today_start + timedelta(days=1)
    next_week = today_start + timedelta(days=7)

    return {
        "total_leads": db.query(Lead).count(),
        "new_leads": db.query(Lead).filter(Lead.status == LeadStatus.new).count(),
        "unresponded": db.query(Lead).filter(Lead.is_unresponded == True).count(),   # noqa: E712
        "missed_calls": db.query(Lead).filter(Lead.is_call_missed == True).count(),  # noqa: E712
        "follow_ups_today": db.query(ScheduledEvent).filter(
            ScheduledEvent.event_datetime >= today_start,
            ScheduledEvent.event_datetime < tomorrow,
            ScheduledEvent.is_done == False,                                         # noqa: E712
        ).count(),
        "follow_ups_upcoming": db.query(ScheduledEvent).filter(
            ScheduledEvent.event_datetime >= tomorrow,
            ScheduledEvent.event_datetime < next_week,
            ScheduledEvent.is_done == False,                                         # noqa: E712
        ).count(),
    }
