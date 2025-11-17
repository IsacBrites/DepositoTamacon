import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { MessageSquare, Send, Loader2, Bot, User as UserIcon } from "lucide-react";
import api from "@/lib/api";
import type { ChatbotMessageIn, ChatbotMessageOut } from "@/types/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Message {
  role: "user" | "assistant";
  content: string;
  snapshot?: ChatbotMessageOut["stock_snapshot"];
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const getErrorMessage = (error: any): string => {
    if (!error) return "Erro ao processar sua pergunta";
    if (typeof error === "string") return error;
    if (typeof error.message === "string") return error.message;
    const detail = error?.response?.data?.detail ?? error?.message;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (typeof first === "string") return first;
      if (first?.msg) return `${first.msg}`;
    }
    try {
      return JSON.stringify(detail);
    } catch {
      return "Erro ao processar sua pergunta";
    }
  };

  const chatMutation = useMutation({
    mutationFn: async (data: ChatbotMessageIn) => {
      const response = await api.post<ChatbotMessageOut>("/chatbot/pergunta", data);
      return response.data;
    },
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          snapshot: data.stock_snapshot,
        },
      ]);
    },
    onError: (error: any) => {
      console.error("Erro ao consultar chatbot", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: getErrorMessage(error),
        },
      ]);
    },
  });

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMessage = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setInput("");
    chatMutation.mutate({ question: userMessage, pergunta: userMessage });
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Chatbot de Estoque</h1>
          <p className="text-muted-foreground mt-2">
            Faça perguntas sobre o seu estoque e receba respostas instantâneas
          </p>
        </div>

        <Card className="flex flex-col" style={{ minHeight: "600px" }}>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Assistente de Estoque
            </CardTitle>
            <CardDescription>
              Pergunte sobre produtos, saldos, movimentações e muito mais
            </CardDescription>
          </CardHeader>

          {/* Messages */}
          <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="rounded-full bg-muted p-4 mb-4">
                  <MessageSquare className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Comece uma conversa</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Digite uma pergunta sobre o estoque, como:
                  <br />
                  "Quais produtos têm menos de 5 unidades?"
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
                >
                  {message.role === "assistant" && (
                    <div className="flex-shrink-0 rounded-full bg-primary p-2">
                      <Bot className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}

                  <div
                    className={`flex flex-col max-w-[80%] ${
                      message.role === "user" ? "items-end" : ""
                    }`}
                  >
                    <div
                      className={`rounded-lg px-4 py-3 ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>

                    {message.snapshot && message.snapshot.length > 0 && (
                      <div className="mt-3 w-full rounded-lg border bg-card p-3">
                        <p className="text-xs font-medium mb-2 text-muted-foreground">
                          Produtos relacionados:
                        </p>
                        <div className="space-y-2">
                          {message.snapshot.map((item) => (
                            <div
                              key={item.product_id}
                              className="flex items-center justify-between text-sm"
                            >
                              <span>{item.product_name || `Produto #${item.product_id}`}</span>
                              <Badge variant="outline">
                                Saldo: {item.balance}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {message.role === "user" && (
                    <div className="flex-shrink-0 rounded-full bg-secondary p-2">
                      <UserIcon className="h-4 w-4 text-secondary-foreground" />
                    </div>
                  )}
                </div>
              ))
            )}

            {chatMutation.isPending && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 rounded-full bg-primary p-2">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
                <div className="rounded-lg bg-muted px-4 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </CardContent>

          {/* Input */}
          <div className="border-t p-4">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                placeholder="Pergunte sobre seu estoque..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={chatMutation.isPending}
                className="flex-1"
              />
              <Button type="submit" disabled={chatMutation.isPending || !input.trim()}>
                {chatMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
