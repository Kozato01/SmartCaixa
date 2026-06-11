import uuid

from fastapi import APIRouter
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from agents.orchestrator import root_agent
from api.schemas import ChatRequest, ChatResponse

router = APIRouter(tags=["Chat"])

APP_NAME = "smartcaixa"
USER_ID = "default"

_session_service = InMemorySessionService()
_runner = Runner(agent=root_agent, app_name=APP_NAME, session_service=_session_service)


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    session_id = payload.session_id or uuid.uuid4().hex
    session = await _session_service.get_session(
        app_name=APP_NAME, user_id=USER_ID, session_id=session_id
    )
    if session is None:
        await _session_service.create_session(
            app_name=APP_NAME, user_id=USER_ID, session_id=session_id
        )

    message = types.Content(role="user", parts=[types.Part(text=payload.message)])
    response_text = ""
    async for event in _runner.run_async(
        user_id=USER_ID, session_id=session_id, new_message=message
    ):
        if event.is_final_response() and event.content and event.content.parts:
            response_text = "".join(part.text or "" for part in event.content.parts)

    return ChatResponse(response=response_text, session_id=session_id)
