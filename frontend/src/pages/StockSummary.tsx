import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Package, Search, AlertTriangle } from "lucide-react";
import api from "@/lib/api";
import type { BalanceOut } from "@/types/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";

export default function StockSummary() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: summary, isLoading } = useQuery({
    queryKey: ["stock-summary"],
    queryFn: async () => {
      const response = await api.get<BalanceOut[]>("/stock/summary", {
        params: { limit: 500 },
      });
      return response.data;
    },
  });

  const filteredSummary = useMemo(() => {
    if (!summary) return [];
    if (!searchTerm) return summary;

    const normalizedSearch = searchTerm.toLowerCase();
    return summary.filter((item) => {
      const name = item.product_name?.toLowerCase() || "";
      return (
        name.includes(normalizedSearch) ||
        item.product_id.toString().includes(searchTerm)
      );
    });
  }, [summary, searchTerm]);

  const sortedSummary = useMemo(() => {
    return [...filteredSummary].sort((a, b) => a.balance - b.balance);
  }, [filteredSummary]);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resumo do Estoque</h1>
          <p className="text-muted-foreground mt-2">
            Visualize o saldo atual de todos os produtos
          </p>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Buscar
            </CardTitle>
            <CardDescription>Encontre produtos por nome ou ID</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Digite o nome ou ID do produto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
          </CardContent>
        </Card>

        {/* Summary Table */}
        <Card>
          <CardHeader>
            <CardTitle>Produtos</CardTitle>
            <CardDescription>
              {sortedSummary.length > 0
                ? `${sortedSummary.length} produto(s) encontrado(s)`
                : "Nenhum produto encontrado"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner text="Carregando resumo..." />
            ) : sortedSummary.length > 0 ? (
              <div className="rounded-md border">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="p-3 text-left font-medium">ID</th>
                        <th className="p-3 text-left font-medium">Produto</th>
                        <th className="p-3 text-left font-medium">Saldo</th>
                        <th className="p-3 text-left font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSummary.map((item) => {
                        const isLowStock = item.balance <= 5;
                        return (
                          <tr
                            key={item.product_id}
                            className={`border-b hover:bg-muted/30 ${
                              isLowStock ? "bg-warning/5" : ""
                            }`}
                          >
                            <td className="p-3 text-muted-foreground">#{item.product_id}</td>
                            <td className="p-3 font-medium">
                              {item.product_name || `Produto #${item.product_id}`}
                            </td>
                            <td className="p-3">
                              <span
                                className={`font-semibold ${
                                  isLowStock ? "text-warning" : "text-foreground"
                                }`}
                              >
                                {item.balance}
                              </span>
                            </td>
                            <td className="p-3">
                              {isLowStock ? (
                                <Badge variant="outline" className="border-warning text-warning">
                                  <AlertTriangle className="mr-1 h-3 w-3" />
                                  Baixo estoque
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="border-success text-success">
                                  Normal
                                </Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Package}
                title="Nenhum produto encontrado"
                description="Nenhum produto corresponde à sua busca"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
