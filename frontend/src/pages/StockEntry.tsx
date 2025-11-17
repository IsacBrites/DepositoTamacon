import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpCircle, ArrowDownCircle, Loader2 } from "lucide-react";
import api from "@/lib/api";
import type { StockMovementIn, StockMovementOut, ProductOut } from "@/types/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function StockEntry() {
  const [productSearch, setProductSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductOut | null>(null);
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: productOptions } = useQuery({
    queryKey: ["product-search", productSearch],
    enabled: productSearch.trim().length > 0,
    queryFn: async () => {
      const response = await api.get<ProductOut[]>("/stock/products", {
        params: { q: productSearch, limit: 20 },
      });
      return response.data;
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });

  const movementMutation = useMutation({
    mutationFn: async (data: StockMovementIn) => {
      const response = await api.post<StockMovementOut>("/stock/movements", data);
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: "Movimentação registrada",
        description: `${movementType === "IN" ? "Entrada" : "Saída"} criada com sucesso`,
      });
      // Reset form
      setSelectedProduct(null);
      setProductSearch("");
      setQuantity("");
      setNote("");
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["stock-summary"] });
      queryClient.invalidateQueries({ queryKey: ["recent-movements"] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
    },
    onError: (error: any) => {
      const message = error.message || "Erro ao registrar movimentação";
      toast({
        variant: "destructive",
        title: "Erro",
        description: message,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProduct || !quantity) {
      toast({
        variant: "destructive",
        title: "Campos obrigatórios",
        description: "Selecione um produto e informe a quantidade",
      });
      return;
    }

    const quantityNum = parseInt(quantity);
    if (quantityNum <= 0) {
      toast({
        variant: "destructive",
        title: "Quantidade inválida",
        description: "A quantidade deve ser maior que zero",
      });
      return;
    }

    movementMutation.mutate({
      product_id: selectedProduct.id,
      movement_type: movementType,
      quantity: quantityNum,
      note: note || undefined,
    });
  };

  const showSuggestions = useMemo(
    () =>
      productOptions &&
      productOptions.length > 0 &&
      (!selectedProduct || productSearch !== selectedProduct.name),
    [productOptions, productSearch, selectedProduct],
  );

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Registrar Movimentação</h1>
          <p className="text-muted-foreground mt-2">
            Adicione entradas ou saídas de produtos no estoque
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Nova Movimentação</CardTitle>
            <CardDescription>Preencha os dados para registrar a operação</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Tabs value={movementType} onValueChange={(v) => setMovementType(v as "IN" | "OUT")}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="IN" className="flex items-center gap-2">
                    <ArrowUpCircle className="h-4 w-4" />
                    Entrada
                  </TabsTrigger>
                  <TabsTrigger value="OUT" className="flex items-center gap-2">
                    <ArrowDownCircle className="h-4 w-4" />
                    Saída
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="space-y-2">
                <Label htmlFor="productSearch">Produto *</Label>
                <div className="relative">
                  <Input
                    id="productSearch"
                    type="text"
                    placeholder="Digite o nome do produto"
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setSelectedProduct(null);
                    }}
                    required
                    autoComplete="off"
                  />
                  {showSuggestions && (
                    <div className="absolute z-10 mt-1 w-full rounded-md border bg-popover shadow-lg">
                      <ul className="max-h-52 overflow-auto">
                        {productOptions?.map((product) => (
                          <li
                            key={product.id}
                            className="cursor-pointer px-3 py-2 text-sm hover:bg-accent"
                            onClick={() => {
                              setSelectedProduct(product);
                              setProductSearch(product.name);
                            }}
                          >
                            <span className="font-medium">{product.name}</span>
                            <span className="ml-2 text-xs text-muted-foreground">#{product.id}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {selectedProduct && (
                  <p className="text-xs text-muted-foreground">
                    Selecionado: {selectedProduct.name} (ID: {selectedProduct.id})
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantidade *</Label>
                <Input
                  id="quantity"
                  type="number"
                  placeholder="Ex: 50"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="note">Observação (opcional)</Label>
                <Textarea
                  id="note"
                  placeholder="Adicione detalhes sobre a movimentação..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={movementMutation.isPending}
              >
                {movementMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  <>
                    {movementType === "IN" ? (
                      <ArrowUpCircle className="mr-2 h-4 w-4" />
                    ) : (
                      <ArrowDownCircle className="mr-2 h-4 w-4" />
                    )}
                    Registrar {movementType === "IN" ? "Entrada" : "Saída"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
