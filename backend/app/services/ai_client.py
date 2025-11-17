from __future__ import annotations

from dataclasses import dataclass

import httpx


class AIConfigurationError(RuntimeError):
    """Raised when the AI provider is missing mandatory configuration (e.g. API key)."""


class AIProviderError(RuntimeError):
    """Raised when the AI provider request/response fails."""


@dataclass
class AIChatClient:
    """
    Lightweight client responsible for calling the configured chat completion provider.

    By default it talks to OpenAI compatible endpoints (e.g. OpenRouter / OpenAI / Azure OpenAI).
    """

    api_key: str | None
    model: str
    base_url: str = "https://openrouter.ai/api/v1"
    temperature: float = 0.1
    timeout_seconds: int = 30
    http_referer: str | None = None
    client_title: str | None = None

    async def complete(self, system_prompt: str, user_prompt: str) -> str:
        """
        Sends a chat completion request and returns the assistant answer text.
        """
        if not self.api_key:
            raise AIConfigurationError("AI_API_KEY is not configured.")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        if self.http_referer:
            headers["HTTP-Referer"] = self.http_referer
        if self.client_title:
            headers["X-Title"] = self.client_title
        payload = {
            "model": self.model,
            "temperature": self.temperature,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }

        normalized_base = self.base_url.rstrip("/")

        try:
            async with httpx.AsyncClient(base_url=normalized_base, timeout=self.timeout_seconds) as client:
                response = await client.post("/chat/completions", headers=headers, json=payload)
                response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            detail = exc.response.text
            status_code = exc.response.status_code
            raise AIProviderError(
                f"AI provider HTTP {status_code}: {detail}"
            ) from exc
        except httpx.HTTPError as exc:
            raise AIProviderError(f"Falha ao se comunicar com o provedor de IA ({exc.__class__.__name__}).") from exc

        data = response.json()
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise AIProviderError("Formato inesperado da resposta do provedor de IA.") from exc
        return content.strip()
