import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, ArrowUpCircle, ArrowDownCircle, ChevronLeft, ChevronRight } from "lucide-react";
import api from "@/lib/api";
import type { StockMovementOut, MovementType } from "@/types/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";

export default function StockMovements() {
  const [productId, setProductId] = useState("");
  const [movementType, setMovementType] = useState<MovementType | "">("");
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data: movements, isLoading } = useQuery({
    queryKey: ["stock-movements", productId, movementType, page],
    queryFn: async () => {
      const params: any = {
        skip: page * limit,
        limit,
      };
      if (productId) params.product_id = parseInt(productId);
      if (movementType) params.movement_type = movementType;

      const response = await api.get<StockMovementOut[]>("/stock/movements", { params });
      return response.data;
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const hasNextPage = movements && movements.length === limit;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Movimentações</h1>
          <p className="text-muted-foreground mt-2">
            Histórico completo de entradas e saídas do estoque
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtros
            </CardTitle>
            <CardDescription>Filtre as movimentações por produto ou tipo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="filterProductId">ID do Produto</Label>
                <Input
                  id="filterProductId"
                  type="number"
                  placeholder="Filtrar por produto..."
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    setPage(0);
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filterType">Tipo de Movimentação</Label>
                <Select
                  value={movementType || "all"}
                  onValueChange={(value) => {
                    setMovementType(value === "all" ? "" : (value as MovementType));
                    setPage(0);
                  }}
                >
                  <SelectTrigger id="filterType">
                    <SelectValue placeholder="Todos os tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="IN">Entrada</SelectItem>
                    <SelectItem value="OUT">Saída</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Movements Table */}
        <Card>
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
            <CardDescription>
              {movements?.length
                ? `Mostrando ${movements.length} movimentações`
                : "Nenhuma movimentação encontrada"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner text="Carregando movimentações..." />
            ) : movements && movements.length > 0 ? (
              <>
                <div className="rounded-md border">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="p-3 text-left font-medium">ID</th>
                          <th className="p-3 text-left font-medium">Produto</th>
                          <th className="p-3 text-left font-medium">Tipo</th>
                          <th className="p-3 text-left font-medium">Quantidade</th>
                          <th className="p-3 text-left font-medium">Usuário</th>
                          <th className="p-3 text-left font-medium">Data/Hora</th>
                        </tr>
                      </thead>
                      <tbody>
                        {movements.map((movement) => (
                          <tr key={movement.id} className="border-b hover:bg-muted/30">
                            <td className="p-3">{movement.id}</td>
                            <td className="p-3 font-medium">
                              {movement.product?.name || `Produto #${movement.product_id}`}
                            </td>
                            <td className="p-3">
                              <Badge
                                variant={movement.movement_type === "IN" ? "default" : "secondary"}
                                className="flex items-center gap-1 w-fit"
                              >
                                {movement.movement_type === "IN" ? (
                                  <ArrowUpCircle className="h-3 w-3" />
                                ) : (
                                  <ArrowDownCircle className="h-3 w-3" />
                                )}
                                {movement.movement_type === "IN" ? "Entrada" : "Saída"}
                              </Badge>
                            </td>
                            <td className="p-3 font-medium">
                              {movement.movement_type === "IN" ? "+" : "-"}
                              {movement.quantity}
                            </td>
                            <td className="p-3 text-muted-foreground">{movement.user.name}</td>
                            <td className="p-3 text-muted-foreground">
                              {formatDate(movement.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Página {page + 1}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={page === 0}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={!hasNextPage}
                    >
                      Próxima
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                icon={Filter}
                title="Nenhuma movimentação encontrada"
                description="Tente ajustar os filtros ou registre uma nova movimentação"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
