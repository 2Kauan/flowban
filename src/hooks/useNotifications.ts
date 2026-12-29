import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationService } from '@/services/notifications/notificationService';
import type { NotificationType } from '@/types/database';

export function useNotifications() {
  const { user } = useAuth();

  /**
   * Insere uma notificação no banco (via Supabase) e dispara push local se o usuário estiver online.
   */
  const createNotification = async ({
    userId,
    actorId,
    projectId,
    type,
    title,
    message,
    link,
  }: {
    userId: string;
    actorId?: string | null;
    projectId?: string | null;
    type: NotificationType;
    title: string;
    message: string;
    link?: string | null;
  }) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          actor_id: actorId ?? null,
          project_id: projectId ?? null,
          type,
          title,
          message,
          link: link ?? null,
        });

      if (error) throw error;

      // Dispara notificação local imediata (push/toast no dispositivo)
      if (userId === user.id) {
        await NotificationService.sendImmediateNotification(title, message, undefined, projectId ?? undefined);
      }
    } catch (err) {
      console.error('[useNotifications] Erro ao criar notificação:', err);
    }
  };

  /* ============================================================
     NOTIFICAÇÕES DE COLABORAÇÃO
     ============================================================ */

  /** Membro adicionado ao projeto */
  const notifyMemberAdded = async (memberId: string, memberName: string, projectName: string, projectId: string) => {
    const actorName = user?.user_metadata?.name || 'Alguém';
    await createNotification({
      userId: memberId,
      actorId: user?.id ?? null,
      projectId,
      type: 'member_added',
      title: 'Você foi adicionado a um projeto',
      message: `${actorName} adicionou você ao projeto "${projectName}".`,
      link: `/project/${projectId}`,
    });
    await NotificationService.sendMemberAddedNotification(memberName, projectName, projectId);
  };

  /** Comentário adicionado em um card */
  const notifyCommentAdded = async (cardId: string, cardTitle: string, commenterName: string, projectId: string, targetUserId: string) => {
    await createNotification({
      userId: targetUserId,
      actorId: user?.id ?? null,
      projectId,
      type: 'comment_added',
      title: 'Novo comentário',
      message: `${commenterName} comentou na tarefa "${cardTitle}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendCommentAddedNotification(cardId, cardTitle, commenterName, projectId);
  };

  /** Solicitação de acesso aprovada */
  const notifyAccessRequestApproved = async (userId: string, projectName: string, projectId: string) => {
    await createNotification({
      userId,
      actorId: user?.id ?? null,
      projectId,
      type: 'access_request_approved',
      title: 'Acesso aprovado',
      message: `Sua solicitação de acesso ao projeto "${projectName}" foi aprovada.`,
      link: `/project/${projectId}`,
    });
    await NotificationService.sendAccessRequestApprovedNotification(projectName, projectId);
  };

  /** Solicitação de acesso rejeitada */
  const notifyAccessRequestRejected = async (userId: string, projectName: string, projectId: string) => {
    await createNotification({
      userId,
      actorId: user?.id ?? null,
      projectId,
      type: 'access_request_rejected',
      title: 'Acesso rejeitado',
      message: `Sua solicitação de acesso ao projeto "${projectName}" foi rejeitada.`,
      link: `/project/${projectId}`,
    });
    await NotificationService.sendAccessRequestRejectedNotification(projectName, projectId);
  };

  /* ============================================================
     NOTIFICAÇÕES DE MOVIMENTO E STATUS
     ============================================================ */

  /** Card movido para outra coluna */
  const notifyCardMoved = async (cardId: string, cardTitle: string, destColumn: string, projectName: string, projectId: string, targetUserId: string) => {
    const actorName = user?.user_metadata?.name || 'Alguém';
    await createNotification({
      userId: targetUserId,
      actorId: user?.id ?? null,
      projectId,
      type: 'card_move',
      title: 'Tarefa movida',
      message: `${actorName} moveu a tarefa "${cardTitle}" para a coluna "${destColumn}" no projeto "${projectName}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendCardMovedNotification(cardId, cardTitle, destColumn, projectName, projectId);
  };

  /** Prioridade alterada */
  const notifyPriorityChanged = async (cardId: string, cardTitle: string, newPriority: string, projectName: string, projectId: string, targetUserId: string) => {
    const actorName = user?.user_metadata?.name || 'Alguém';
    await createNotification({
      userId: targetUserId,
      actorId: user?.id ?? null,
      projectId,
      type: 'priority_change',
      title: 'Prioridade alterada',
      message: `${actorName} alterou a prioridade da tarefa "${cardTitle}" para "${newPriority}" no projeto "${projectName}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendPriorityChangeNotification(cardId, cardTitle, newPriority, projectName, projectId);
  };

  /** Sub-tarefa concluída */
  const notifySubtaskComplete = async (subtaskId: string, subtaskTitle: string, parentCardTitle: string, projectId: string, targetUserId: string) => {
    await createNotification({
      userId: targetUserId,
      actorId: user?.id ?? null,
      projectId,
      type: 'subtask_complete',
      title: 'Sub-tarefa concluída',
      message: `A sub-tarefa "${subtaskTitle}" da tarefa "${parentCardTitle}" foi concluída.`,
      link: `/project/${projectId}?card=${subtaskId}`,
    });
    await NotificationService.sendSubtaskCompleteNotification(subtaskId, subtaskTitle, parentCardTitle, projectId);
  };

  /* ============================================================
     NOTIFICAÇÕES DE PRAZO
     ============================================================ */

  /** Prazo em 24h */
  const notifyDue24h = async (cardId: string, cardTitle: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'due_24h',
      title: 'Prazo em 24 horas',
      message: `Falta 1 dia para o vencimento da tarefa "${cardTitle}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendDue24hNotification(cardId, cardTitle, projectId);
  };

  /** Prazo em 12h */
  const notifyDue12h = async (cardId: string, cardTitle: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'due_12h',
      title: 'Prazo em 12 horas',
      message: `Faltam 12 horas para o vencimento da tarefa "${cardTitle}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendDue12hNotification(cardId, cardTitle, projectId);
  };

  /** Prazo em 2h */
  const notifyDue2h = async (cardId: string, cardTitle: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'due_2h',
      title: 'Prazo em 2 horas',
      message: `Faltam 2 horas para o vencimento da tarefa "${cardTitle}".`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendDue2hNotification(cardId, cardTitle, projectId);
  };

  /** Tarefa atrasada (overdue) */
  const notifyOverdue = async (cardId: string, cardTitle: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'overdue',
      title: 'Tarefa atrasada',
      message: `A tarefa "${cardTitle}" está com o prazo vencido.`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendOverdueNotification(cardId, cardTitle, projectId);
  };

  /** Prazo estendido */
  const notifyDueDateExtended = async (cardId: string, cardTitle: string, newDueDate: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'due_extended',
      title: 'Prazo estendido',
      message: `O prazo da tarefa "${cardTitle}" foi alterado para ${newDueDate}.`,
      link: `/project/${projectId}?card=${cardId}`,
    });
    await NotificationService.sendDueDateExtendedNotification(cardId, cardTitle, newDueDate, projectId);
  };

  /* ============================================================
     NOTIFICAÇÕES DE SISTEMA E CONTA
     ============================================================ */

  /** Limite de projeto gratuito atingido */
  const notifyFreeLimitReached = async (projectName: string, projectId: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId,
      type: 'free_limit_reached',
      title: 'Limite de projetos gratuitos atingido',
      message: `Você atingiu o limite de projetos gratuitos no projeto "${projectName}".`,
      link: `/project/${projectId}`,
    });
    await NotificationService.sendFreeLimitReachedNotification(projectName, projectId);
  };

  /** Falha de sincronização offline */
  const notifyOfflineSyncFailed = async (itemType: string, itemTitle: string, projectId?: string) => {
    await createNotification({
      userId: user!.id,
      actorId: null,
      projectId: projectId ?? null,
      type: 'offline_sync_failed',
      title: 'Sincronização offline falhou',
      message: `Não foi possível sincronizar "${itemType}: ${itemTitle}". Tente novamente quando estiver online.`,
    });
    await NotificationService.sendOfflineSyncFailedNotification(itemType, itemTitle, projectId);
  };

  return {
    createNotification,
    notifyMemberAdded,
    notifyCommentAdded,
    notifyAccessRequestApproved,
    notifyAccessRequestRejected,
    notifyCardMoved,
    notifyPriorityChanged,
    notifySubtaskComplete,
    notifyDue24h,
    notifyDue12h,
    notifyDue2h,
    notifyOverdue,
    notifyDueDateExtended,
    notifyFreeLimitReached,
    notifyOfflineSyncFailed,
  };
}
