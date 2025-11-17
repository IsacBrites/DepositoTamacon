import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Package, TrendingDown, ArrowUpCircle, ArrowDownCircle, MessageSquare, Activity } from "lucide-react";
import api from "@/lib/api";
import type { BalanceOut, StockMovementOut } from "@/types/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ["stock-summary"],
    queryFn: async () => {
      const response = await api.get<BalanceOut[]>("/stock/summary", {
        params: { limit: 500 },
      });
      return response.data;
    },
  });

  const { data: movements, isLoading: movementsLoading } = useQuery({
    queryKey: ["recent-movements"],
    queryFn: async () => {
      const response = await api.get<StockMovementOut[]>("/stock/movements", {
        params: { limit: 5 },
      });
      return response.data;
    },
  });

  const totalItems =
    summary?.reduce((sum, item) => sum + Number(item.balance ?? 0), 0) || 0;
  const lowStockProducts =
    summary?.filter((item) => Number(item.balance ?? 0) <= 5) || [];
  const lowStockCount = lowStockProducts.length;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Visão geral do estoque
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Total de Itens</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{totalItems}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Produtos cadastrados
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Baixo Estoque</CardTitle>
              <TrendingDown className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
              ) : (
                <div className="space-y-2">
                  <div className="text-2xl font-bold text-warning">{lowStockCount}</div>
                  {lowStockCount === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhum produto com estoque baixo (saldo &gt; 5)
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        {lowStockCount === 1
                          ? "1 produto com saldo ≤ 5"
                          : `${lowStockCount} produtos com saldo ≤ 5`}
                      </p>
                      <ul className="space-y-1">
                        {lowStockProducts.map((item) => (
                          <li key={item.product_id} className="text-xs text-muted-foreground">
                            {item.product_name || `Produto #${item.product_id}`} — estoque baixo
                            {typeof item.balance !== "undefined"
                              ? ` (saldo: ${Number(item.balance)})`
                              : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Atividade Recente</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{movements?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Últimas movimentações
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
            <CardDescription>Acesse funcionalidades principais do sistema</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link to="/stock/entry">
                <ArrowUpCircle className="h-5 w-5" />
                Registrar Entrada
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link to="/stock/entry">
                <ArrowDownCircle className="h-5 w-5" />
                Registrar Saída
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link to="/chatbot">
                <MessageSquare className="h-5 w-5" />
                Abrir Chatbot
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link to="/stock/summary">
                <Package className="h-5 w-5" />
                Ver Resumo
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Recent Movements */}
        <Card>
          <CardHeader>
            <CardTitle>Últimas Movimentações</CardTitle>
            <CardDescription>Histórico recente de entradas e saídas</CardDescription>
          </CardHeader>
          <CardContent>
            {movementsLoading ? (
              <LoadingSpinner text="Carregando movimentações..." />
            ) : movements && movements.length > 0 ? (
              <div className="space-y-3">
                {movements.map((movement) => (
                  <div
                    key={movement.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      {movement.movement_type === "IN" ? (
                        <ArrowUpCircle className="h-5 w-5 text-success" />
                      ) : (
                        <ArrowDownCircle className="h-5 w-5 text-destructive" />
                      )}
                      <div>
                        <p className="font-medium">
                          {movement.product?.name || `Produto #${movement.product_id}`}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {movement.user.name} • {formatDate(movement.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={movement.movement_type === "IN" ? "default" : "secondary"}>
                        {movement.movement_type === "IN" ? "+" : "-"}{movement.quantity}
                      </Badge>
                    </div>
                  </div>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link to="/stock/movements">Ver todas as movimentações</Link>
                </Button>
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-8">
                Nenhuma movimentação registrada ainda
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
