import { cn } from "@/utils/helpers";
import type { StatusAtivo, StatusTermo, TipoMovimentacao } from "@/types";
import {
  statusAtivoLabels,
  statusTermoLabels,
  tipoMovimentacaoLabels,
} from "@/utils/helpers";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "primary" | "success" | "warning" | "danger" | "gray";
  size?: "sm" | "md";
  dot?: boolean;
}

export default function Badge({
  children,
  variant = "gray",
  size = "md",
  dot = false,
}: BadgeProps) {
  const variantClasses = {
    primary: "bg-primary-100 text-primary-700",
    success: "bg-success-50 text-success-700",
    warning: "bg-warning-50 text-warning-700",
    danger: "bg-danger-50 text-danger-700",
    gray: "bg-gray-100 text-gray-700",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-0.5 text-xs",
  };

  const dotColors = {
    primary: "bg-primary-500",
    success: "bg-success-500",
    warning: "bg-warning-500",
    danger: "bg-danger-500",
    gray: "bg-gray-500",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        variantClasses[variant],
        sizeClasses[size]
      )}
    >
      {dot && (
        <span className={cn("w-1.5 h-1.5 rounded-full", dotColors[variant])} />
      )}
      {children}
    </span>
  );
}

// Badge específico para Status de Ativo
export function StatusAtivoBadge({ status }: { status: StatusAtivo }) {
  const variantMap: Record<StatusAtivo, BadgeProps["variant"]> = {
    em_estoque: "primary",
    em_uso: "success",
    em_manutencao: "warning",
    baixado: "gray",
  };

  return (
    <Badge variant={variantMap[status]} dot>
      {statusAtivoLabels[status]}
    </Badge>
  );
}

// Badge específico para Status de Termo
export function StatusTermoBadge({ status }: { status: StatusTermo }) {
  const variantMap: Record<StatusTermo, BadgeProps["variant"]> = {
    pendente: "warning",
    assinado: "success",
    recusado: "danger",
  };

  return (
    <Badge variant={variantMap[status]} dot>
      {statusTermoLabels[status]}
    </Badge>
  );
}

// Badge específico para Tipo de Movimentação
export function TipoMovimentacaoBadge({ tipo }: { tipo: TipoMovimentacao }) {
  const variantMap: Record<TipoMovimentacao, BadgeProps["variant"]> = {
    entrega: "success",
    devolucao: "primary",
    troca: "warning",
    manutencao: "warning",
    retorno_manutencao: "primary",
    baixa: "gray",
  };

  return (
    <Badge variant={variantMap[tipo]}>{tipoMovimentacaoLabels[tipo]}</Badge>
  );
}
