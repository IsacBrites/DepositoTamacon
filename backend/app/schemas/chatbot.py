from __future__ import annotations

from decimal import Decimal
from typing import List

from pydantic import BaseModel, Field, ConfigDict, model_validator


class ChatbotMessageIn(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    question: str = Field(
        ...,
        max_length=500,
        description="Pergunta enviada pelo usuario ADM para o chatbot.",
    )

    @model_validator(mode="before")
    @classmethod
    def accept_pergunta_alias(cls, data: object) -> object:
        if isinstance(data, dict):
            if "question" not in data and "pergunta" in data:
                data["question"] = data["pergunta"]
        return data


class ChatbotStockInsight(BaseModel):
    product_id: int
    product_name: str
    balance: Decimal


class ChatbotMessageOut(BaseModel):
    answer: str = Field(..., description="Resposta interpretada da IA.")
    stock_snapshot: List[ChatbotStockInsight]
