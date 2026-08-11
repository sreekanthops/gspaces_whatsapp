"""
WhatsApp Business Cloud API integration.
Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
"""
import os
import httpx
from typing import Optional

WA_API_VERSION = "v19.0"
WA_PHONE_ID = os.getenv("WA_PHONE_NUMBER_ID", "")
WA_TOKEN = os.getenv("WA_ACCESS_TOKEN", "")
WA_BASE = f"https://graph.facebook.com/{WA_API_VERSION}"


async def send_text_message(to: str, body: str) -> dict:
    """Send a text message via WhatsApp Cloud API."""
    url = f"{WA_BASE}/{WA_PHONE_ID}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": to,
        "type": "text",
        "text": {"body": body},
    }
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {WA_TOKEN}",
                     "Content-Type": "application/json"},
        )
        r.raise_for_status()
        return r.json()


async def mark_message_read(wa_message_id: str) -> None:
    url = f"{WA_BASE}/{WA_PHONE_ID}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "status": "read",
        "message_id": wa_message_id,
    }
    async with httpx.AsyncClient(timeout=10) as client:
        await client.post(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {WA_TOKEN}"},
        )


def extract_message_text(msg: dict) -> Optional[str]:
    """Pull text content from a webhook message object."""
    msg_type = msg.get("type", "text")
    if msg_type == "text":
        return msg.get("text", {}).get("body", "")
    if msg_type == "image":
        caption = msg.get("image", {}).get("caption", "")
        return f"[Image]{': ' + caption if caption else ''}"
    if msg_type == "audio":
        return "[Voice message]"
    if msg_type == "document":
        fname = msg.get("document", {}).get("filename", "file")
        return f"[Document: {fname}]"
    if msg_type == "button":
        return msg.get("button", {}).get("text", "[Button reply]")
    if msg_type == "interactive":
        ir = msg.get("interactive", {})
        if ir.get("type") == "button_reply":
            return ir.get("button_reply", {}).get("title", "[Interactive]")
        return "[Interactive message]"
    return f"[{msg_type}]"
