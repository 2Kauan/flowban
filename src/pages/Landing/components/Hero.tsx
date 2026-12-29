import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowRight, Calendar } from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  useDndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  type PointerSensorOptions,
  type SensorDescriptor,
} from '@dnd-kit/core';


/* ------------------------------------------------------------------ */
/* Tipos                                                              */
/* ------------------------------------------------------------------ */

type Priority = 'low' | 'medium' | 'high';

type ColumnId = 'todo' | 'doing' | 'done';

interface KanbanCard {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  assignees: string[];
  columnId: ColumnId;
}

interface KanbanColumn {
  id: ColumnId;
  title: string;
}

const COLUMN_IDS: ColumnId[] = ['todo', 'doing', 'done'];

const COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: 'A Fazer' },
  { id: 'doing', title: 'Fazendo' },
  { id: 'done', title: 'Concluído' },
];

// Fluxo controlado: A Fazer → Fazendo → Concluído → A Fazer (loop contínuo)
const NEXT_COLUMN: Record<ColumnId, ColumnId> = {
  todo: 'doing',
  doing: 'done',
  done: 'todo',
};

const PRIORITY_COLORS: Record<Priority, string> = {
  low: 'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-blue-100 text-blue-700 border border-blue-200',
  high: 'bg-red-100 text-red-700 border border-red-200',
};

/* ------------------------------------------------------------------ */
/* Dados iniciais (mock)                                              */
/* ------------------------------------------------------------------ */

const INITIAL_CARDS: KanbanCard[] = [
  // A Fazer
  {
    id: 'card-1',
    title: 'Redesenhar página inicial',
    description: 'Criar novo layout responsivo e moderno',
    priority: 'high',
    dueDate: '15/01',
    assignees: ['AB', 'CD'],
    columnId: 'todo',
  },
  {
    id: 'card-2',
    title: 'Planejar integração de pagamentos',
    description: 'Definir gateways e fluxo de checkout',
    priority: 'medium',
    dueDate: '20/01',
    assignees: ['EF'],
    columnId: 'todo',
  },
  // Fazendo
  {
    id: 'card-3',
    title: 'Implementar autenticação',
    description: 'Login, cadastro e recuperação de senha',
    priority: 'high',
    dueDate: '10/01',
    assignees: ['GH', 'IJ'],
    columnId: 'doing',
  },
  {
    id: 'card-4',
    title: 'Desenvolver painel de projetos',
    description: 'Dashboard com visão geral das tarefas',
    priority: 'medium',
    dueDate: '25/01',
    assignees: ['KL'],
    columnId: 'doing',
  },
  // Concluído
  {
    id: 'card-5',
    title: 'Criar estrutura do banco de dados',
    description: 'Modelagem de tabelas e relações',
    priority: 'low',
    dueDate: '05/01',
    assignees: ['MN'],
    columnId: 'done',
  },
  {
    id: 'card-6',
    title: 'Configurar ambiente de desenvolvimento',
    description: 'Variáveis de ambiente e CI/CD',
    priority: 'low',
    dueDate: '01/01',
    assignees: ['OP', 'QR'],
    columnId: 'done',
  },
];

/* ------------------------------------------------------------------ */
/* Subcomponente: Conteúdo do card                                    */
/* ------------------------------------------------------------------ */

type CardContentProps = {
  card: KanbanCard;
};

function CardContent({ card }: CardContentProps) {
  return (
    <div className="flex flex-col gap-3 p-5">
      {/* Prioridade + prazo */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <span
          className={`text-xs font-semibold px-2 py-1 rounded ${PRIORITY_COLORS[card.priority]}`}
        >
          {card.priority === 'high'
            ? 'Alta'
            : card.priority === 'medium'
            ? 'Média'
            : 'Baixa'}
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          {card.dueDate}
        </span>
      </div>

      {/* Título */}
      <h4 className="font-semibold text-sm sm:text-base text-foreground leading-snug">
        {card.title}
      </h4>

      {/* Descrição */}
      <p className="text-sm text-muted-foreground leading-relaxed">
        {card.description}
      </p>

      {/* Responsáveis + status */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mt-2 pt-2 border-t border-border/40">
        <div className="flex -space-x-1.5 sm:-space-x-2">
          {card.assignees.map((initials, idx) => (
            <div
              key={idx}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[10px] sm:text-xs font-semibold text-foreground"
              title={initials}
            >
              {initials}
            </div>
          ))}
          {card.assignees.length > 2 && (
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-primary text-primary-foreground border-2 border-background flex items-center justify-center text-[10px] sm:text-xs font-semibold">
              +{card.assignees.length - 2}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
          <span>Ativo</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Subcomponente: Card                                                */
/* ------------------------------------------------------------------ */

type CardProps = {
  card: KanbanCard;
  isAutoMoving: boolean;
};

function KanbanCard({ card, isAutoMoving }: CardProps) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: card.id,
  });

  const { active } = useDndContext();
  const isCurrentlyDragging = active?.id === card.id;

  const isDraggingOrAuto = isCurrentlyDragging || isAutoMoving;

  const baseCardClass = `
    relative flex flex-col gap-3
    p-5
    rounded-2xl
    border border-border/60
    bg-card
    shadow-lg
    transition-all duration-200 ease-out
    will-change-auto
    ${isAutoMoving ? 'shadow-xl -translate-y-2' : ''}
  `;

  const overlayCardClass = `
    p-5
    rounded-2xl
    border border-primary/50
    bg-card/95
    shadow-[0_20px_40px_-10px_rgba(0,0,0,0.30)]
    z-50
    w-full
    max-w-[460px]
  `;

  return (
    <>
      {/* Card original no quadro */}
      <motion.div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        style={{
          opacity: isCurrentlyDragging ? 0 : 1,
          pointerEvents: isCurrentlyDragging ? 'none' : 'auto',
        }}
        layout
        layoutId={card.id}
        className={baseCardClass}
        animate={{
          scale: isAutoMoving ? 1.02 : 1,
        }}
        transition={{
          duration: 0.18,
          ease: 'easeOut',
        }}
        whileHover={
          !isDraggingOrAuto
            ? { y: -4, scale: 1.02 }
            : undefined
        }
        whileTap={
          !isDraggingOrAuto ? { scale: 0.98 } : undefined
        }
      >
        <CardContent card={card} />
      </motion.div>

      {/* DragOverlay: representação flutuante que acompanha o ponteiro */}
      {isCurrentlyDragging && (
        <DragOverlay>
          <motion.div
            animate={{
              scale: 1.04,
              rotate: -1,
            }}
            transition={{
              duration: 0.18,
              ease: 'easeOut',
            }}
            className={overlayCardClass}
          >
            <CardContent card={card} />
          </motion.div>
        </DragOverlay>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Subcomponente: Coluna                                              */
/* ------------------------------------------------------------------ */

type ColumnProps = {
  id: ColumnId;
  title: string;
  cards: KanbanCard[];
  isAutoMovingCardId: string | null;
};

function KanbanColumn({ id, title, cards, isAutoMovingCardId }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const { over } = useDndContext();
  const isDraggingOver = over?.id === id && isOver;

  return (
    <div
      ref={setNodeRef}
      className={`
        flex flex-col h-full w-full min-w-0
        transition-all duration-200 ease-out
        ${isDraggingOver ? 'border-2 border-primary/60 bg-primary/5 rounded-2xl p-2' : ''}
      `}
    >
      <div className="flex items-center justify-between mb-3">
        <h3
          className={`font-semibold text-sm sm:text-base text-foreground flex items-center gap-2 ${
            isDraggingOver ? 'text-primary' : ''
          }`}
        >
          {title}
        </h3>
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
          {cards.length}
        </span>
      </div>

      <div className="flex-1 flex flex-col gap-3 min-h-[240px]">
        {cards.map((card) => (
          <KanbanCard
            key={card.id}
            card={card}
            isAutoMoving={isAutoMovingCardId === card.id}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Componente principal: Hero                                         */
/* ------------------------------------------------------------------ */

export function Hero() {
  /* --- Efeito de glow do mouse (existente) --- */
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 30, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 30, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX - window.innerWidth / 2) * 0.5;
      const y = (e.clientY - window.innerHeight / 2) * 0.5;
      mouseX.set(x);
      mouseY.set(y);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  /* --- Estado do Kanban --- */
  const [columns, setColumns] = useState<Record<ColumnId, KanbanCard[]>>(() => {
    const initial: Record<ColumnId, KanbanCard[]> = {
      todo: [],
      doing: [],
      done: [],
    };
    INITIAL_CARDS.forEach((card) => {
      initial[card.columnId].push(card);
    });
    return initial;
  });

  const [isAutoMovingCardId, setIsAutoMovingCardId] = useState<string | null>(
    null,
  );
  const [autoState, setAutoState] = useState<
    'idle' | 'animating' | 'dragging' | 'paused'
  >('idle');
  const [lastInteraction, setLastInteraction] = useState<number>(0);
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const autoTimerRef = useRef<number | null>(null);
  const animationTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);
  const reduceMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  /* --- dnd-kit: sensores e contexto --- */
  const sensors: SensorDescriptor<PointerSensorOptions>[] = useMemo(
    () => [
      {
        sensor: PointerSensor,
        options: {
          activationConstraint: { distance: 8 },
        },
      },
    ],
    [],
  );
  /* --- Interação do usuário --- */
  const isUserInteracting = useMemo(() => {
    const idleTime = Date.now() - lastInteraction;
    return (
      autoState === 'dragging' ||
      idleTime < 4000 ||
      !isWindowFocused ||
      !isTabVisible
    );
  }, [autoState, lastInteraction, isWindowFocused, isTabVisible]);

  /* --- Cancelar timer automático pendente --- */
  const cancelAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (animationTimerRef.current !== null) {
      window.clearTimeout(animationTimerRef.current);
      animationTimerRef.current = null;
    }
  }, []);

  /* --- Agendar próximo movimento automático --- */
  const scheduleNextAutoMove = useCallback(() => {
    if (!isMountedRef.current) return;
    cancelAutoTimer();

    if (autoState !== 'idle') return;
    if (isUserInteracting) return;

    const intervalMs = reduceMotion ? 0 : 4000;

    autoTimerRef.current = window.setTimeout(() => {
      if (!isMountedRef.current) return;
      if (autoState !== 'idle') return;
      if (isUserInteracting) return;

      performAutoMove();
    }, intervalMs);
  }, [autoState, isUserInteracting, reduceMotion, cancelAutoTimer]);

  /* --- Executar um único movimento automático --- */
  const performAutoMove = useCallback(() => {
    if (!isMountedRef.current) return;
    if (autoState !== 'idle') return;
    if (isUserInteracting) return;

    // Encontra a primeira coluna de origem que tenha cards
    const sourceColumn = COLUMN_IDS.find((col) => columns[col].length > 0);

    if (!sourceColumn) {
      // Sem cards para mover, reagendar
      scheduleNextAutoMove();
      return;
    }

    const targetColumn = NEXT_COLUMN[sourceColumn];
    const cardToMove = columns[sourceColumn][0];

    if (!cardToMove) {
      scheduleNextAutoMove();
      return;
    }

    setAutoState('animating');
    setIsAutoMovingCardId(cardToMove.id);

    // Aguarda a animação de deslocamento (aprox. 1000ms) antes de aplicar no estado
    animationTimerRef.current = window.setTimeout(() => {
      if (!isMountedRef.current) return;

      setColumns((prev) => {
        const sourceCards = [...prev[sourceColumn]];
        const targetCards = [...prev[targetColumn]];

        const removed = sourceCards.shift();
        if (!removed) return prev;

        targetCards.push(removed);

        return {
          ...prev,
          [sourceColumn]: sourceCards,
          [targetColumn]: targetCards,
        };
      });

      setIsAutoMovingCardId(null);
      setAutoState('idle');
      animationTimerRef.current = null;

      // Agenda próximo movimento após o intervalo
      scheduleNextAutoMove();
    }, reduceMotion ? 0 : 1000);
  }, [
    columns,
    autoState,
    isUserInteracting,
    reduceMotion,
    scheduleNextAutoMove,
  ]);

  /* --- Efeito principal de agendamento automático --- */
  useEffect(() => {
    if (!isMountedRef.current) return;

    // Se estiver idle e não interagindo, agenda o próximo movimento
    if (autoState === 'idle' && !isUserInteracting) {
      scheduleNextAutoMove();
    }

    return () => {
      cancelAutoTimer();
    };
  }, [autoState, isUserInteracting, scheduleNextAutoMove, cancelAutoTimer]);

  /* --- Ciclo de vida: foco da janela e visibilidade da aba --- */
  useEffect(() => {
    isMountedRef.current = true;

    const handleFocus = () => {
      setIsWindowFocused(true);
      setAutoState('idle');
    };
    const handleBlur = () => {
      setIsWindowFocused(false);
      setAutoState('paused');
      cancelAutoTimer();
    };
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
      if (document.hidden) {
        setAutoState('paused');
        cancelAutoTimer();
      } else {
        setIsWindowFocused(true);
        setAutoState('idle');
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );

      cancelAutoTimer();
    };
  }, [cancelAutoTimer]);

  /* --- Handlers de drag and drop --- */

  const handleDragStart = useCallback(() => {
    setLastInteraction(Date.now());
    setAutoState('dragging');
    cancelAutoTimer();
  }, [cancelAutoTimer]);

  const handleDragEnd = useCallback(
    (event: { active: { id: unknown }; over: { id: unknown } | null }) => {
      const { active, over: dragOver } = event;
      const cardId = active.id as string;

      setLastInteraction(Date.now());
      setAutoState('paused');

      if (!dragOver || dragOver.id === active.id) return;

      const targetColumnId = dragOver.id as ColumnId;

      // Descobre a coluna atual do card
      let currentColumnId: ColumnId | null = null;
      for (const col of COLUMN_IDS) {
        if (columns[col].some((c) => c.id === cardId)) {
          currentColumnId = col;
          break;
        }
      }

      if (!currentColumnId || currentColumnId === targetColumnId) return;

      setColumns((prev) => {
        const sourceCards = [...prev[currentColumnId]];
        const targetCards = [...prev[targetColumnId]];

        const cardIndex = sourceCards.findIndex((c) => c.id === cardId);
        if (cardIndex === -1) return prev;

        const [removed] = sourceCards.splice(cardIndex, 1);
        if (!removed) return prev;

        targetCards.push(removed);

        return {
          ...prev,
          [currentColumnId]: sourceCards,
          [targetColumnId]: targetCards,
        };
      });
    },
    [columns],
  );

  /* --- Ciclo de vida: foco da janela e visibilidade da aba --- */
  useEffect(() => {
    isMountedRef.current = true;

    const handleFocus = () => setIsWindowFocused(true);
    const handleBlur = () => setIsWindowFocused(false);
    const handleVisibilityChange = () =>
      setIsTabVisible(!document.hidden);

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );

      if (autoTimerRef.current) {
        window.clearInterval(autoTimerRef.current);
      }
    };
  }, []);

  /* --- Renderização --- */
  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-32 overflow-hidden">
      {/* Background Glow following mouse */}
      <motion.div
        style={{ x: springX, y: springY }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px] pointer-events-none"
      />

      <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center">

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-8 md:mt-12 text-5xl md:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl leading-[1.1] mb-6"
        >
          Organize ideias. Entregue resultados.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10"
        >
          O FlowBan é um Kanban poderoso impulsionado por <b>Inteligência Artificial</b>. Transforme textos e imagens em tarefas automaticamente em uma plataforma premium e minimalista.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex justify-center mb-20"
        >
          <Link
            to="/register"
            className="flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-lg text-lg font-semibold hover:bg-primary/90 transition-all hover:scale-105 shadow-[0_0_40px_rgba(192,132,252,0.4)]"
          >
            Começar Gratuitamente
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>

        {/* Convite para testar o Kanban */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="mb-6 text-sm md:text-base text-muted-foreground"
        >
          Teste o Kanban abaixo: clique e arraste os cards entre as colunas.
        </motion.p>

        {/* Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="w-full max-w-5xl rounded-2xl md:rounded-3xl border border-border/50 bg-background/50 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Mockup Header/Browser Bar */}
          <div className="h-12 border-b border-border/50 bg-muted/30 flex items-center px-4 gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/80" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
              <div className="w-3 h-3 rounded-full bg-green-500/80" />
            </div>
            <div className="mx-auto w-1/3 h-6 bg-background rounded-md border border-border/50 flex items-center justify-center">
              <span className="text-[10px] text-muted-foreground font-mono">flowban.app</span>
            </div>
          </div>

          {/* Mockup Body (Kanban Board UI) */}
          <div className="p-4 md:p-8 bg-background">
            <DndContext
              sensors={sensors}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full">
                {COLUMNS.map((col) => (
                  <KanbanColumn
                    key={col.id}
                    id={col.id}
                    title={col.title}
                    cards={columns[col.id]}
                    isAutoMovingCardId={isAutoMovingCardId}
                  />
                ))}
              </div>
            </DndContext>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
