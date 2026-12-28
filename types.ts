export type Papel = 'proprietario' | 'administrador' | 'editor' | 'leitor'
export type TipoTransacao = 'receita' | 'despesa' | 'transferencia' | 'pagamento_fatura'
export type StatusTransacao = 'pendente' | 'efetivada' | 'cancelada'

export interface Carteira { id: string; nome: string; arquivada: boolean; created_at: string }
export interface CarteiraComPapel extends Carteira { papel: Papel }
export interface Categoria { id: string; carteira_id: string; nome: string; tipo: 'receita' | 'despesa'; arquivada: boolean }
export interface Conta {
  id: string; carteira_id: string; nome: string; tipo: string; instituicao: string | null
  saldo_inicial: number; data_saldo_inicial: string; visibilidade: 'compartilhada' | 'privada'
  proprietario_id: string | null; arquivada: boolean
}
export interface SaldoConta {
  conta_id: string; carteira_id: string; nome: string; tipo: string; visibilidade: string
  proprietario_id: string | null; arquivada: boolean; saldo_inicial: number; saldo_atual: number
  a_receber: number; a_pagar: number
}
export interface Transacao {
  id: string; carteira_id: string; tipo: TipoTransacao; descricao: string; valor: number; data: string
  mes: string; status: StatusTransacao; data_efetivacao: string | null; categoria_id: string | null
  conta_id: string | null; conta_destino_id: string | null; cartao_id: string | null
  fatura_id: string | null; parcelamento_id: string | null; parcela_num: number | null
  parcela_total: number | null; recorrencia_id: string | null; observacao: string | null; divida_id?: string | null
}
export interface ResumoMensal {
  carteira_id: string; mes: string; receitas_efetivadas: number; receitas_pendentes: number
  despesas_efetivadas: number; despesas_pendentes: number
}
export interface Recorrencia {
  id: string; carteira_id: string; tipo: 'receita' | 'despesa'; descricao: string; valor: number
  categoria_id: string | null; conta_id: string | null; cartao_id: string | null; dia_mes: number
  parcelas_restantes: number | null; ativa: boolean; observacao: string | null; divida_id?: string | null
}
export interface Convite {
  id: string; carteira_id: string; email: string; papel: Papel; status: string; created_at: string; expira_em: string
}
export interface MembroDetalhe { user_id: string; nome: string | null; email: string; papel: Papel; desde: string }

export const PAPEIS: Record<Papel, string> = {
  proprietario: 'Proprietário', administrador: 'Administrador', editor: 'Editor', leitor: 'Leitor',
}
export const TIPOS_CONTA: Record<string, string> = {
  corrente: 'Conta corrente', poupanca: 'Poupança', dinheiro: 'Dinheiro', carteira_digital: 'Carteira digital',
  beneficio: 'Benefício (vale)', investimento: 'Investimento',
}

export interface DividaView {
  id: string; carteira_id: string; tipo: 'a_pagar' | 'a_receber'; credor: string; descricao: string | null
  valor_original: number; valor_acordado: number | null; negativada: boolean; data_origem: string | null
  prazo_oferta: string | null; prioridade: number | null; status: 'ativa' | 'negociada' | 'cancelada'
  observacao: string | null; valor_devido: number; pago: number; restante: number; desconto_obtido: number
}
export interface Oferta { id: string; carteira_id: string; divida_id: string; parcelas: number; valor_parcela: number }
