import { Users as UsersIcon, Clock } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Users() {
  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gerenciar Usuários</h1>
          <p className="text-muted-foreground mt-2">
            Controle de perfis e permissões de usuários
          </p>
        </div>

        <Card className="border-dashed">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto rounded-full bg-muted p-4 mb-4 w-fit">
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle className="flex items-center justify-center gap-2">
              <UsersIcon className="h-5 w-5" />
              Em Breve
            </CardTitle>
            <CardDescription>
              Esta funcionalidade está em desenvolvimento
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Em breve você poderá gerenciar perfis de usuários, definir permissões de acesso
              e controlar quem pode realizar cada tipo de operação no sistema.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
