from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum

from app.database import Base


class LeadStatus(str, enum.Enum):
    new = "new"
    contacted = "contacted"
    follow_up = "follow_up"
    closed = "closed"
    lost = "lost"


class MessageDirection(str, enum.Enum):
    inbound = "inbound"
    outbound = "outbound"


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=True)
    source = Column(String(60), default="whatsapp")           # meta_ads / whatsapp / manual
    status = Column(Enum(LeadStatus), default=LeadStatus.new)
    ad_campaign = Column(String(200), nullable=True)

    # LLM derived fields
    summary = Column(Text, nullable=True)
    intent = Column(String(200), nullable=True)               # short intent label
    sentiment = Column(String(30), nullable=True)             # positive/neutral/negative
    next_action = Column(Text, nullable=True)                 # LLM suggested next step

    # Tracking
    last_message_at = Column(DateTime, nullable=True)
    last_outbound_at = Column(DateTime, nullable=True)
    last_call_attempted_at = Column(DateTime, nullable=True)
    call_connected = Column(Boolean, default=False)
    is_unresponded = Column(Boolean, default=False)           # we haven't replied yet
    is_call_missed = Column(Boolean, default=False)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))

    messages = relationship("Message", back_populates="lead", cascade="all, delete-orphan",
                            order_by="Message.timestamp")
    scheduled_events = relationship("ScheduledEvent", back_populates="lead",
                                    cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False)
    wa_message_id = Column(String(100), unique=True, nullable=True)
    direction = Column(Enum(MessageDirection), nullable=False)
    content = Column(Text, nullable=False)
    media_type = Column(String(30), nullable=True)            # text/image/audio/document
    media_url = Column(String(500), nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_read = Column(Boolean, default=False)

    lead = relationship("Lead", back_populates="messages")


class ScheduledEvent(Base):
    __tablename__ = "scheduled_events"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False)
    title = Column(String(300), nullable=False)
    event_datetime = Column(DateTime, nullable=True)
    raw_text = Column(Text, nullable=True)                    # original extracted text
    is_done = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    lead = relationship("Lead", back_populates="scheduled_events")


class CallLog(Base):
    __tablename__ = "call_logs"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False)
    attempted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    connected = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

    lead = relationship("Lead")
