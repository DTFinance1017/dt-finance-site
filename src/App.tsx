import { lazy, Suspense, type ComponentType } from "react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import Home from "@/pages/Home";
import { isAuthenticated, isInterno } from "./utils/auth";
import { ModalProvider } from "@/context/ModalContext";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { Seo } from "@/components/Seo";
import { AvisoCookies } from "@/components/AvisoCookies";

// A home vai no arquivo principal; as demais páginas são baixadas só quando
// abertas. Assim quem chega pela home não carrega o código das áreas de
// demonstração (gráficos, geração de PDF e de planilha).
// Se o arquivo de uma página não existir mais (site republicado com a aba
// aberta), recarrega uma vez para pegar a versão nova.
function pagina<T extends ComponentType<any>>(importar: () => Promise<{ default: T }>) {
  return lazy(() =>
    importar().then(
      (m) => {
        sessionStorage.removeItem("dtf_recarregou");
        return m;
      },
      (erro) => {
        if (sessionStorage.getItem("dtf_recarregou")) throw erro;
        sessionStorage.setItem("dtf_recarregou", "1");
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      },
    ),
  );
}

const Platform = pagina(() => import("@/pages/Platform"));
const Dashboard = pagina(() => import("@/pages/Dashboard"));
const Interno = pagina(() => import("@/pages/Interno"));
const Login = pagina(() => import("@/pages/Login"));
const NotFound = pagina(() => import("@/pages/not-found"));
const NossoFoco = pagina(() => import("@/pages/NossoFoco"));
const Solucoes = pagina(() => import("@/pages/Solucoes"));
const Metodologia = pagina(() => import("@/pages/Metodologia"));
const Sobre = pagina(() => import("@/pages/Sobre"));

function ProtectedClientRoute({ component: Component }: { component: ComponentType }) {
  if (!isAuthenticated()) return <Redirect to="/login" />;
  if (isInterno()) return <Redirect to="/interno" />;
  return <Component />;
}

function ProtectedInternoRoute({ component: Component }: { component: ComponentType }) {
  if (!isAuthenticated()) return <Redirect to="/login" />;
  if (!isInterno()) return <Redirect to="/dashboard" />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/nosso-foco" component={NossoFoco} />
      <Route path="/solucoes" component={Solucoes} />
      <Route path="/metodologia" component={Metodologia} />
      <Route path="/sobre" component={Sobre} />
      <Route path="/quem-somos">{() => <Redirect to="/sobre" />}</Route>
      <Route path="/plataforma" component={Platform} />
      <Route path="/login" component={Login} />
      <Route path="/cliente" component={Login} />
      <Route path="/dashboard">
        {() => <ProtectedClientRoute component={Dashboard} />}
      </Route>
      <Route path="/dashboard/:section">
        {() => <ProtectedClientRoute component={Dashboard} />}
      </Route>
      <Route path="/interno">
        {() => <ProtectedInternoRoute component={Interno} />}
      </Route>
      <Route path="/interno/:section">
        {() => <ProtectedInternoRoute component={Interno} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <ModalProvider>
        <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
          <Router />
        </Suspense>
        <WhatsAppFloat />
        <Seo />
        <AvisoCookies />
      </ModalProvider>
    </WouterRouter>
  );
}

export default App;
