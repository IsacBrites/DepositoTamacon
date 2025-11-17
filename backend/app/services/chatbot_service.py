from __future__ import annotations

import logging
import unicodedata
from decimal import Decimal
from typing import List, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.products import Product
from app.models.stock_movements import StockMovement
from app.models.users import User
from app.schemas.chatbot import ChatbotStockInsight
from app.services.ai_client import AIChatClient, AIProviderError
from app.services.stock_service import StockSnapshot, get_stock_snapshot

logger = logging.getLogger(__name__)


class ChatbotService:
    """
    Assiste o usuário com perguntas sobre estoque: saldos, movimentações e sugestões de compra.
    """

    def __init__(self, ai_client: AIChatClient):
        self.ai_client = ai_client

    async def answer_question(
        self,
        *,
        db: Session,
        question: str,
        requester: User | None = None,
    ) -> tuple[str, List[ChatbotStockInsight]]:
        snapshot = get_stock_snapshot(db=db)
        if not snapshot:
            raise ValueError("stock_snapshot_empty")

        normalized_question = self._normalize_text(question)

        relevant_snapshot = self._filter_relevant_snapshot(question=normalized_question, snapshot=snapshot)
        stock_for_prompt = relevant_snapshot or [item for item in snapshot if item.balance > 0] or snapshot[:5]

        movements = self._get_recent_movements(db, limit=10)

        system_prompt = self._build_system_prompt(requester=requester)
        user_prompt = self._build_user_prompt(
            question=question,
            snapshot=stock_for_prompt,
            movements=movements,
        )

        try:
            answer = await self.ai_client.complete(system_prompt=system_prompt, user_prompt=user_prompt)
        except AIProviderError as exc:
            logger.warning("AI provider failed: %s", exc)
            answer = "Não foi possível contatar a IA agora. Procure um administrador."

        insights = [
            ChatbotStockInsight(
                product_id=item.product_id,
                product_name=item.product_name,
                balance=item.balance,
            )
            for item in relevant_snapshot
        ]
        return answer, insights

    @staticmethod
    def _build_system_prompt(requester: User | None) -> str:
        requester_name = requester.name if requester else "usuario ADM"
        return (
            "Voce é um assistente de estoque da Tamacon. "
            f"Responda a {requester_name} sobre saldos, movimentações e sugestões de compra. "
            "Use apenas os dados de estoque e movimentações fornecidos. "
            "Se a pergunta for claramente fora do contexto de estoque, diga que só responde sobre estoque. "
            "Responda em texto simples, sem usar negrito, markdown ou HTML. "
            "Formate quantidades sem casas decimais desnecessárias (ex.: 12 em vez de 12.000000). "
            "Se não houver dados suficientes, informe de forma objetiva."
        )

    @staticmethod
    def _format_balance(balance: Decimal) -> str:
        if balance == balance.to_integral():
            return str(int(balance))
        normalized = balance.normalize()
        text = format(normalized, "f")
        if "." in text:
            text = text.rstrip("0").rstrip(".")
        return text

    @staticmethod
    def _movement_label(movement_type: str) -> str:
        if movement_type == "IN":
            return "Entrada"
        if movement_type == "OUT":
            return "Saída"
        return movement_type

    @classmethod
    def _build_user_prompt(
        cls,
        *,
        question: str,
        snapshot: Sequence[StockSnapshot],
        movements: list[dict],
    ) -> str:
        stock_lines = "\n".join(
            f"- {item.product_name} (ID {item.product_id}): saldo {cls._format_balance(item.balance)}"
            for item in snapshot
            if item.balance is not None
        ) or "Nenhum produto cadastrado."

        movement_lines = "\n".join(
            f"- {cls._movement_label(m['movement_type'])} de {cls._format_balance(m['quantity'])} em {m['product_name']} "
            f"(ID {m['product_id']}), por {m['user_name']} em {m['created_at']}"
            for m in movements
        ) or "Nenhuma movimentação recente."

        return (
            f"Pergunta do usuario: {question.strip()}\n\n"
            "Dados de estoque relevantes:\n"
            f"{stock_lines}\n\n"
            "Movimentações recentes (máx 10):\n"
            f"{movement_lines}\n\n"
            "Responda de forma direta à pergunta usando apenas as informações acima. "
            "Se a pergunta for de compras, cite itens com saldo baixo ou zero quando aplicável."
        )

    @staticmethod
    def _normalize_text(text: str) -> str:
        normalized = unicodedata.normalize("NFKD", text or "")
        return "".join(ch for ch in normalized if not unicodedata.combining(ch)).lower()

    def _filter_relevant_snapshot(
        self, *, question: str, snapshot: Sequence[StockSnapshot]
    ) -> list[StockSnapshot]:
        normalized_question = question
        relevant: list[StockSnapshot] = []

        for item in snapshot:
            if not item.product_name:
                continue
            normalized_name = self._normalize_text(item.product_name)
            if not normalized_name:
                continue
            tokens = [token for token in normalized_name.split() if len(token) >= 3]
            has_match = normalized_name in normalized_question or any(
                token in normalized_question for token in tokens
            )
            if has_match:
                relevant.append(item)

        return relevant

    def _get_recent_movements(self, db: Session, limit: int = 10) -> list[dict]:
        stmt = (
            select(
                StockMovement.product_id,
                StockMovement.movement_type,
                StockMovement.quantity,
                StockMovement.created_at,
                Product.name.label("product_name"),
                User.name.label("user_name"),
            )
            .join(Product, StockMovement.product_id == Product.id)
            .join(User, StockMovement.user_id == User.id)
            .order_by(StockMovement.created_at.desc())
            .limit(limit)
        )

        rows = db.execute(stmt).all()
        return [
            {
                "product_id": r.product_id,
                "product_name": r.product_name,
                "movement_type": r.movement_type,
                "quantity": Decimal(r.quantity),
                "created_at": r.created_at.strftime("%d/%m/%Y %H:%M") if r.created_at else "",
                "user_name": r.user_name,
            }
            for r in rows
        ]
