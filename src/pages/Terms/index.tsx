import { Link } from 'react-router-dom';
import { FileText, Shield, CheckCircle, Mail } from 'lucide-react';

export default function Terms() {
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
            <FileText size={24} />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">Termos de Serviço</h1>
          <p className="text-muted-foreground text-sm">
            Última atualização: {new Date().toLocaleDateString('pt-BR')}
          </p>
        </div>

        <div className="space-y-6 text-sm text-muted-foreground/90 leading-relaxed max-w-none mx-auto">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <CheckCircle size={18} /> 1. Aceitação dos Termos
            </h2>
            <p>
              Ao acessar ou usar o <strong>FlowBan</strong>, você concorda com estes Termos de Serviço e com nossa{' '}
              <Link to="/privacidade" className="text-primary hover:underline font-medium ml-1">
                Política de Privacidade
              </Link>
              . Se não concordar, não use nosso serviço.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 2. Uso do Serviço
            </h2>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li>
                Você deve ter pelo menos 13 anos para criar uma conta.
              </li>
              <li>
                Você é responsável por manter suas credenciais de acesso seguras.
              </li>
              <li>
                Não use o FlowBan para fins ilegais, fraudulentos ou que violem direitos de terceiros.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 3. Conta e Perfil
            </h2>
            <p>
              Você pode criar uma conta gratuitamente com 1 projeto completo. Projetos adicionais são pagos
              separadamente. Você pode excluir sua conta a qualquer momento nas configurações do aplicativo.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 4. Pagamentos
            </h2>
            <p>
              Compras de projetos adicionais são processadas pela Asaas (PIX Copia e Cola ou Cartão de Crédito).
              O FlowBan não armazena dados de cartão de crédito; essas informações são tratadas diretamente pelo
              processador de pagamento.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 5. Propriedade Intelectual
            </h2>
            <p>
              Todo o conteúdo do FlowBan (texto, imagens, logotipos, design, código) é de propriedade da FlowBan
              ou de seus licenciadores. Você não pode copiar, modificar ou distribuir nosso conteúdo sem
              autorização.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Shield size={18} /> 6. Limitação de Responsabilidade
            </h2>
            <p>
              O FlowBan é fornecido "como está", sem garantias de qualquer tipo. Não nos responsabilizamos por
              danos indiretos decorrentes do uso ou incapacidade de usar o serviço.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Mail size={18} /> 7. Contato
            </h2>
            <p>
              Para dúvidas sobre estes Termos, entre em contato pelo e-mail:
              <strong>termos@flowban.app</strong> ou use a seção de Contato no site.
            </p>
          </section>

          <div className="mt-8 pt-6 border-t border-border/40 text-xs text-muted-foreground/60 text-center">
            FlowBan — Gestão Ágil para Equipes de Tecnologia.{' '}
            <Link to="/privacidade" className="text-primary hover:underline font-medium ml-1">
              Política de Privacidade
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
