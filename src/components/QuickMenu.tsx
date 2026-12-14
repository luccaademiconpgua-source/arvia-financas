import { useLocation, useNavigate } from "react-router";
import { BarChart3, CalendarCheck, CreditCard, MinusCircle, PlusCircle, ScanLine, Sparkles, Target } from "lucide-react";
import CircularNavigation, { type NavItem } from "./ui/circular-navigation";
import { useUI } from "../store/ui";

/** Os atalhos do menu circular: dois lançamentos rápidos e as telas mais usadas. */
const items: NavItem[] = [
  { name: "Novo gasto", icon: MinusCircle, href: "#novo-gasto" },
  { name: "Receita", icon: PlusCircle, href: "#nova-receita" },
  { name: "Escanear", icon: ScanLine, href: "/escanear" },
  { name: "Assistente", icon: Sparkles, href: "/assistente" },
  { name: "Agenda", icon: CalendarCheck, href: "/agenda" },
  { name: "Cartões", icon: CreditCard, href: "/cartoes" },
  { name: "Metas", icon: Target, href: "/metas" },
  { name: "Relatórios", icon: BarChart3, href: "/relatorios" },
];

/** Menu circular de atalhos da Arvia. Fica no Shell, fora do cabeçalho com desfoque (que prenderia o position: fixed);
 *  os botões da barra de baixo e do cabeçalho só chamam toggleQuick. */
export function QuickMenu() {
  const isOpen = useUI((s) => s.quickOpen);
  const onToggle = useUI((s) => s.toggleQuick);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const openTx = useUI((s) => s.openTx);
  return (
    <CircularNavigation
      navItems={items}
      isOpen={isOpen}
      toggleMenu={onToggle}
      activeHref={pathname}
      label="Atalhos da Arvia"
      closeLabel="Fechar atalhos"
      onNavigate={(item, event) => {
        event.preventDefault();
        if (item.href === "#novo-gasto") openTx({ type: "despesa" });
        else if (item.href === "#nova-receita") openTx({ type: "receita" });
        else navigate(item.href);
      }}
    />
  );
}
