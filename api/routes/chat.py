import uuid

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from agents.orchestrator import root_agent
from api.schemas import ChatRequest, ChatResponse

router = APIRouter(tags=["Chat"])

APP_NAME = "smartcaixa"
USER_ID = "default"
MAX_PHOTO_BYTES = 8 * 1024 * 1024
ALLOWED_PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic"}

_session_service = InMemorySessionService()
_runner = Runner(agent=root_agent, app_name=APP_NAME, session_service=_session_service)


async def _run_agent(session_id: str | None, parts: list[types.Part]) -> ChatResponse:
    session_id = session_id or uuid.uuid4().hex
    session = await _session_service.get_session(
        app_name=APP_NAME, user_id=USER_ID, session_id=session_id
    )
    if session is None:
        await _session_service.create_session(
            app_name=APP_NAME, user_id=USER_ID, session_id=session_id
        )

    message = types.Content(role="user", parts=parts)
    response_text = ""
    async for event in _runner.run_async(
        user_id=USER_ID, session_id=session_id, new_message=message
    ):
        if event.is_final_response() and event.content and event.content.parts:
            response_text = "".join(part.text or "" for part in event.content.parts)

    return ChatResponse(response=response_text, session_id=session_id)


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    return await _run_agent(payload.session_id, [types.Part(text=payload.message)])


@router.post("/chat/photo", response_model=ChatResponse)
async def chat_photo(
    file: UploadFile = File(...),
    message: str = Form(""),
    session_id: str | None = Form(None),
):
    """Envia uma foto de produtos junto com a mensagem (ex.: 'esses saíram' ou
    'comprei esses para a loja') para o agente identificar e movimentar
    vendas/estoque."""
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_PHOTO_TYPES:
        raise HTTPException(400, "Envie uma imagem JPG, PNG, WEBP ou HEIC.")
    data = await file.read()
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(400, "A foto é muito grande (máximo 8 MB).")

    text = message.strip() or (
        "Analise a foto e me diga quais produtos do meu catálogo você reconhece."
    )
    parts = [
        types.Part(text=text),
        types.Part.from_bytes(data=data, mime_type=content_type),
    ]
    return await _run_agent(session_id, parts)
