from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.dependencies import get_current_active_user, get_db
from app.models.users import User
from app.schemas.chatbot import ChatbotMessageIn, ChatbotMessageOut
from app.services.ai_client import AIChatClient, AIConfigurationError, AIProviderError
from app.services.chatbot_service import ChatbotService

router = APIRouter(prefix="/chatbot", tags=["chatbot"])

chatbot_service = ChatbotService(
    ai_client=AIChatClient(
        api_key=settings.AI_API_KEY,
        model=settings.AI_MODEL,
        base_url=settings.AI_BASE_URL,
        temperature=settings.AI_TEMPERATURE,
        timeout_seconds=settings.AI_TIMEOUT_SECONDS,
        http_referer=settings.AI_HTTP_REFERER,
        client_title=settings.AI_CLIENT_TITLE,
    )
)


@router.post(
    "/pergunta",
    response_model=ChatbotMessageOut,
    status_code=status.HTTP_200_OK,
    summary="Permite que o usuario ADM consulte o estoque em linguagem natural.",
)
async def pergunta_chatbot(
    payload: ChatbotMessageIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    try:
        answer, snapshot = await chatbot_service.answer_question(
            db=db, question=payload.question, requester=current_user
        )
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Configurar as variaveis de IA antes de usar o chatbot.",
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Falha ao obter resposta do provedor de IA: {exc}",
        ) from exc
    except ValueError as exc:
        if str(exc) == "stock_snapshot_empty":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Nenhum produto cadastrado para consulta.",
            ) from exc
        raise

    return ChatbotMessageOut(answer=answer, stock_snapshot=snapshot)
