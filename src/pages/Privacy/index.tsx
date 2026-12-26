import { Link } from 'react-router-dom';
import { Shield, FileText, Mail, Clock } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/20 relative overflow-hidden p-4 sm:p-8 lg:p-16">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/10 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-3xl bg-background rounded-3xl shadow-2xl border border-border/50 p-8 sm:p-12 relative z-10 flex flex-col">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 text-primary mb-4">
            <Shield size={24} />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">Política de Privacidade</h1>
          <p className="text-muted-foreground text-sm">
            Última atualização: {new Date().toLocaleDateString('pt-BR')}
          </p>
        </div>

        <div className="space-y-6 text-sm text-muted-foreground/90 leading-relaxed max-w-none mx-auto">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <FileText size={18} /> 1. Introdução
            </h2>
            <p>
              Bem-vindo ao <strong>FlowBan</strong>. Esta Política de Privacidade explica como coletamos, usamos,
              divulgamos e protegemos suas informações quando você usa nosso aplicativo de gestão ágil (Kanban),
              disponível para web e Android.
            </p>
            <p>
              Ao acessar ou usar o FlowBan, você concorda com as práticas descritas neste documento. Se você não
              concordar, por favor, não use nosso serviço.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Mail size={18} /> 2. Informações que Coletamos
            </h2>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li>
                <strong>Cadastro de conta:</strong> nome, e-mail e senha (armazenada de forma segura pelo Supabase).
              </li>
              <li>
                <strong>Perfil:</strong> foto de avatar, cargo e configurações pessoais.
              </li>
              <li>
                <strong>Dados do projeto:</strong> títulos, descrições, cartões, colunas, prazos, anexos e comentários
                dos quadros Kanban que você criar ou acessar.
              </li>
              <li>
                <strong>Integrações:</strong> se você conectar sua conta do Google (Agenda, Tarefas, Drive, etc.),
                coletamos os tokens de acesso necessários para sincronização.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Clock size={18} /> 3. Como Usamos Suas Informações
            </h2>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li>Para autenticar e manter sua sessão ativa.</li>
              <li>Para sincronizar seus quadros Kanban em tempo real entre dispositivos.</li>
              <li>Para enviar notificações de prazos e atividades da equipe.</li>
              <li>Para processar pagamentos de projetos adicionais (via Asaas).</li>
              <li>Para melhorar a experiência do usuário e corrigir problemas técnicos.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 4. Compartilhamento de Dados
            </h2>
            <p>
              Não vendemos seus dados a terceiros. Suas informações são compartilhadas apenas com:
            </p>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li><strong>Membros do projeto:</strong> usuários convidados para quadros que você compartilhar.</li>
              <li><strong>Supabase:</strong> hospedagem segura do banco de dados e autenticação.</li>
              <li><strong>Asaas:</strong> processamento de pagamentos (somente dados de transação).</li>
              <li><strong>Google:</strong> apenas se você ativar integrações com o Google Workspace.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Clock size={18} /> 5. Retenção e Seus Direitos
            </h2>
            <p>
              Você pode acessar, corrigir, exportar ou excluir seus dados a qualquer tempo nas Configurações do
              aplicativo ou entrando em contato conosco. Dados excluídos são removidos permanentemente de nossos
              servidores, exceto quando exigido por lei.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Mail size={18} /> 6. Contato
            </h2>
            <p>
              Se tiver dúvidas sobre esta Política de Privacidade, entre em contato pelo e-mail:
              <strong>privacidade@flowban.app</strong> ou use a seção de Contato no site.
            </p>
          </section>

          <div className="mt-8 pt-6 border-t border-border/40 text-xs text-muted-foreground/60 text-center">
            FlowBan — Gestão Ágil para Equipes de Tecnologia.{' '}
            <Link to="/termos" className="text-primary hover:underline font-medium ml-1">
              Termos de Serviço
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
