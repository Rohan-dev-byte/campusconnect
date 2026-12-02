from datetime import datetime, timezone
from threading import Lock
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Header, status
from pydantic import BaseModel, Field

from app.supabase_client import SUPABASE_CONFIGURED, supabase

router = APIRouter(prefix="/api", tags=["CampusConnect API"])
DEFAULT_TEST_STUDENT_ID = "22222222-2222-2222-2222-222222222222"


class RegistrationRequest(BaseModel):
    event_id: str = Field(min_length=1)


class EventRequest(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=10, max_length=1000)
    date: str
    time: str
    location: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=40)
    capacity: int = Field(ge=1, le=2000)


# Useful no-setup mode for UI development. Supabase stays the source of truth when
# credentials are configured.
DEMO_EVENTS = [
    {"id": "ai-build-night", "title": "AI Build Night", "description": "An evening of rapid prototyping, mentor office hours, and demos for people building with AI.", "date": "2026-12-10", "time": "17:30", "location": "Innovation Hub", "category": "Technology", "capacity": 80, "status": "open", "organizer_id": "11111111-1111-1111-1111-111111111111", "color": "violet"},
    {"id": "design-jam", "title": "Design Jam: Better Campus", "description": "Bring a campus problem and leave with a tested concept, prototype, and new collaborators.", "date": "2026-12-13", "time": "10:00", "location": "Library Studio", "category": "Design", "capacity": 40, "status": "open", "organizer_id": "11111111-1111-1111-1111-111111111111", "color": "coral"},
    {"id": "rover-lab", "title": "Autonomous Rover Lab", "description": "See student-built rovers in action and learn how to start your own hardware project.", "date": "2026-12-17", "time": "15:00", "location": "Engineering Maker Space", "category": "Engineering", "capacity": 30, "status": "open", "organizer_id": "11111111-1111-1111-1111-111111111111", "color": "blue"},
    {"id": "open-source", "title": "Open Source Sprint", "description": "A friendly contribution session for first-time and experienced open-source contributors.", "date": "2026-12-21", "time": "11:00", "location": "CS Commons", "category": "Community", "capacity": 60, "status": "open", "organizer_id": "11111111-1111-1111-1111-111111111111", "color": "green"},
]
DEMO_REGISTRATIONS: list[dict] = []
DEMO_LOCK = Lock()


def _demo_event(event_id: str) -> dict:
    event = next((item for item in DEMO_EVENTS if item["id"] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    booked = sum(item["event_id"] == event_id for item in DEMO_REGISTRATIONS)
    return {**event, "booked_seats": booked, "seats_left": max(0, event["capacity"] - booked)}


def _enrich_supabase_event(event: dict, booked_counts: dict[str, int], index: int = 0) -> dict:
    booked = booked_counts.get(event["id"], 0)
    capacity = event.get("capacity") or 0
    colors = ["violet", "coral", "blue", "green"]
    return {
        "description": "Campus event open for student registration.",
        "date": "2026-12-10",
        "time": "17:30",
        "location": "Main Campus",
        "category": "Campus",
        "color": colors[index % len(colors)],
        **event,
        "booked_seats": booked,
        "seats_left": max(0, capacity - booked),
    }


@router.get("/events", summary="Browse all campus events")
def list_events(search: Optional[str] = None, category: Optional[str] = None):
    if SUPABASE_CONFIGURED:
        query = supabase.table("events").select("id, title, capacity, status, organizer_id")
        if search:
            query = query.ilike("title", f"%{search}%")
        rows = query.execute().data or []
        reg_rows = supabase.table("registrations").select("event_id").execute().data or []
        booked_counts: dict[str, int] = {}
        for reg in reg_rows:
            eid = reg.get("event_id")
            if eid:
                booked_counts[eid] = booked_counts.get(eid, 0) + 1
        return [_enrich_supabase_event(row, booked_counts, i) for i, row in enumerate(rows)]
    results = [_demo_event(event["id"]) for event in DEMO_EVENTS]
    if search:
        needle = search.lower()
        results = [event for event in results if needle in (event["title"] + event["description"] + event["location"]).lower()]
    if category and category.lower() != "all":
        results = [event for event in results if event["category"].lower() == category.lower()]
    return results


@router.get("/events/{event_id}", summary="Get single event details")
def get_event_details(event_id: str):
    if not SUPABASE_CONFIGURED:
        return _demo_event(event_id)
    event_res = supabase.table("events").select("*").eq("id", event_id).execute()
    if not event_res.data:
        raise HTTPException(status_code=404, detail="Event not found")
    event = event_res.data[0]
    count = supabase.table("registrations").select("id", count="exact").eq("event_id", event_id).execute().count or 0
    return {**event, "booked_seats": count, "seats_left": max(0, event["capacity"] - count)}


@router.post("/events", status_code=status.HTTP_201_CREATED, summary="Create a campus event")
def create_event(payload: EventRequest, x_user_id: Optional[str] = Header(default="11111111-1111-1111-1111-111111111111")):
    event = {**payload.model_dump(), "id": str(uuid4()), "status": "open", "organizer_id": x_user_id, "color": "violet"}
    if SUPABASE_CONFIGURED:
        result = supabase.table("events").insert(event).execute()
        return result.data[0]
    with DEMO_LOCK:
        DEMO_EVENTS.append(event)
    return {**event, "booked_seats": 0, "seats_left": event["capacity"]}


@router.post("/registrations", status_code=status.HTTP_201_CREATED, summary="Register student for an event")
def register_for_event(payload: RegistrationRequest, x_user_id: Optional[str] = Header(default=DEFAULT_TEST_STUDENT_ID)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if SUPABASE_CONFIGURED:
        event_res = supabase.table("events").select("*").eq("id", payload.event_id).execute()
        if not event_res.data:
            raise HTTPException(status_code=404, detail="Event not found")
        event = event_res.data[0]
        if event["status"] != "open":
            raise HTTPException(status_code=400, detail="Event is closed for registration")
        existing = supabase.table("registrations").select("id").eq("user_id", x_user_id).eq("event_id", payload.event_id).execute()
        if existing.data:
            raise HTTPException(status_code=409, detail="DUPLICATE_REGISTRATION")
        count = supabase.table("registrations").select("id", count="exact").eq("event_id", payload.event_id).execute().count or 0
        if count >= event["capacity"]:
            raise HTTPException(status_code=409, detail="EVENT_FULL")
        saved = supabase.table("registrations").insert({"user_id": x_user_id, "event_id": payload.event_id}).execute().data[0]
        return {"id": saved["id"], "event_id": payload.event_id, "status": "REGISTERED"}
    with DEMO_LOCK:
        event = _demo_event(payload.event_id)
        if event["status"] != "open":
            raise HTTPException(status_code=400, detail="Event is closed for registration")
        if any(item["user_id"] == x_user_id and item["event_id"] == payload.event_id for item in DEMO_REGISTRATIONS):
            raise HTTPException(status_code=409, detail="DUPLICATE_REGISTRATION")
        if event["seats_left"] == 0:
            raise HTTPException(status_code=409, detail="EVENT_FULL")
        registration = {"id": str(uuid4()), "user_id": x_user_id, "event_id": payload.event_id, "created_at": datetime.now(timezone.utc).isoformat()}
        DEMO_REGISTRATIONS.append(registration)
    return {"id": registration["id"], "event_id": payload.event_id, "status": "REGISTERED"}


@router.get("/me/registrations", summary="Get registered events for current student")
def get_my_registrations(x_user_id: Optional[str] = Header(default=DEFAULT_TEST_STUDENT_ID)):
    if SUPABASE_CONFIGURED:
        return supabase.table("registrations").select("id, created_at, events(id, title, capacity, status)").eq("user_id", x_user_id).execute().data
    return [{**item, "events": _demo_event(item["event_id"])} for item in DEMO_REGISTRATIONS if item["user_id"] == x_user_id]


@router.get("/events/{event_id}/registrations", summary="View attendees for owned event")
def get_event_attendees(event_id: str, x_user_id: Optional[str] = Header(default="11111111-1111-1111-1111-111111111111")):
    if not SUPABASE_CONFIGURED:
        event = _demo_event(event_id)
        if event["organizer_id"] != x_user_id:
            raise HTTPException(status_code=403, detail="Forbidden: You can only view attendees for events you own")
        return [{"id": item["id"], "created_at": item["created_at"], "users": {"id": item["user_id"], "email": "student1@campus.edu", "role": "student"}} for item in DEMO_REGISTRATIONS if item["event_id"] == event_id]
    event = supabase.table("events").select("organizer_id").eq("id", event_id).execute()
    if not event.data:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.data[0]["organizer_id"] != x_user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You can only view attendees for events you own")
    return supabase.table("registrations").select("id, created_at, users(id, email, role)").eq("event_id", event_id).execute().data
