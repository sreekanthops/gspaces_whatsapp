from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models import LeadStatus, MessageDirection


# ── Messages ─────────────────────────────────────────────────────────────────

class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    direction: MessageDirection
    content: str
    media_type: Optional[str] = None
    media_url: Optional[str] = None
    timestamp: datetime
    is_read: bool


# ── Scheduled Events ──────────────────────────────────────────────────────────

class ScheduledEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    event_datetime: Optional[datetime] = None
    raw_text: Optional[str] = None
    is_done: bool
    created_at: datetime


# ── Lead ──────────────────────────────────────────────────────────────────────

class LeadBase(BaseModel):
    phone: str
    name: Optional[str] = None
    source: Optional[str] = "whatsapp"
    ad_campaign: Optional[str] = None


class LeadCreate(LeadBase):
    pass


class LeadUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[LeadStatus] = None
    ad_campaign: Optional[str] = None
    call_connected: Optional[bool] = None
    notes: Optional[str] = None


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    phone: str
    name: Optional[str] = None
    source: str
    status: LeadStatus
    ad_campaign: Optional[str] = None
    summary: Optional[str] = None
    intent: Optional[str] = None
    sentiment: Optional[str] = None
    next_action: Optional[str] = None
    last_message_at: Optional[datetime] = None
    last_outbound_at: Optional[datetime] = None
    last_call_attempted_at: Optional[datetime] = None
    call_connected: bool
    is_unresponded: bool
    is_call_missed: bool
    created_at: datetime
    updated_at: datetime
    messages: List[MessageOut] = []
    scheduled_events: List[ScheduledEventOut] = []


class LeadSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    phone: str
    name: Optional[str] = None
    status: LeadStatus
    sentiment: Optional[str] = None
    intent: Optional[str] = None
    summary: Optional[str] = None
    next_action: Optional[str] = None
    last_message_at: Optional[datetime] = None
    is_unresponded: bool
    is_call_missed: bool
    message_count: int = 0
    scheduled_event_count: int = 0


# ── Stats ─────────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_leads: int
    new_leads: int
    unresponded: int
    missed_calls: int
    follow_ups_today: int
    follow_ups_upcoming: int


# ── WhatsApp Webhook ──────────────────────────────────────────────────────────

class WAContact(BaseModel):
    wa_id: str
    profile: Optional[dict] = None


class WAMessage(BaseModel):
    id: str
    from_: str
    timestamp: str
    type: str
    text: Optional[dict] = None
    image: Optional[dict] = None
    audio: Optional[dict] = None
    document: Optional[dict] = None


class SendMessageRequest(BaseModel):
    lead_id: int
    message: str


class LogCallRequest(BaseModel):
    lead_id: int
    connected: bool
    notes: Optional[str] = None
