import { LocalNotifications } from '@capacitor/local-notifications';
import { subHours, subDays, subMinutes, isPast } from 'date-fns';

export class NotificationService {
  /**
   * Garante a criação do canal de notificações de alta importância no Android
   */
  static async initChannels(): Promise<void> {
    try {
      await LocalNotifications.createChannel({
        id: 'flowban_notifications',
        name: 'Alertas e Prazos do FlowBan',
        description: 'Notificações de alta importância, lembretes de tarefas e prazos',
        importance: 5, // IMPORTANCE_HIGH (banner popup, som, vibração e exibição em segundo plano)
        visibility: 1, // VISIBILITY_PUBLIC (visível na tela de bloqueio)
        vibration: true,
        lights: true,
        lightColor: '#863BFF'
      });
      console.log('[Notification] Canal "flowban_notifications" configurado com sucesso.');
    } catch (err) {
      console.warn('Falha ao registrar canal de notificações:', err);
    }
  }

  /**
   * Request permissions for local notifications.
   * Returns true if granted.
   */
  static async requestPermissions(): Promise<boolean> {
    let capacitorGranted = false;
    let webGranted = false;

    try {
      // Pede permissão pro SO ou Navegador pelo Capacitor
      const status = await LocalNotifications.requestPermissions();
      capacitorGranted = status.display === 'granted';
      if (capacitorGranted) {
        await this.initChannels();
      }
    } catch (error) {
      console.warn('Falha ao pedir permissão de notificações no Capacitor:', error);
    }

    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        webGranted = permission === 'granted';
      }
    } catch (error) {
      console.warn('Falha ao pedir permissão de notificações no Navegador:', error);
    }

    return capacitorGranted || webGranted;
  }

  /**
   * Envia uma notificação imediata usando Capacitor ou Web Notification API
   */
  /**
   * Envia uma notificação imediata usando Capacitor ou Web Notification API
   */
  static async sendImmediateNotification(title: string, body: string, cardId?: string, projectId?: string): Promise<void> {
    try {
      await this.initChannels();
      const notificationId = Math.floor(Math.random() * 1000000);
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: notificationId,
            schedule: { at: new Date() },
            channelId: 'flowban_notifications',
            smallIcon: 'ic_stat_logo',
            iconColor: '#863BFF',
            extra: { cardId, projectId }
          }
        ]
      });
      console.log(`[Notification] Notificação via Capacitor disparada: ${title}`);
    } catch (error) {
      console.warn('Falha ao disparar notificação via Capacitor:', error);
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(title, { body, icon: '/logo-branca-cropped.png' });
        n.onclick = () => {
          window.focus();
          if (projectId) {
            window.location.href = cardId ? `/project/${projectId}?card=${cardId}` : `/project/${projectId}`;
          }
        };
        console.log(`[Notification] Notificação via Web API disparada: ${title}`);
      } catch (err) {
        console.warn('Falha ao disparar notificação via Web API:', err);
      }
    }
  }

  /**
   * Agenda múltiplos alertas de prazo de uma tarefa no AlarmManager do Android
   * para dispararem AUTOMATICAMENTE no horário exato, mesmo com o aplicativo fechado.
   */
  static async scheduleAllTaskReminders(cardId: string, title: string, dueDateStr: string | null, projectId?: string): Promise<void> {
    if (!dueDateStr) return;

    try {
      await this.initChannels();
      const dueDate = new Date(dueDateStr);
      if (isNaN(dueDate.getTime())) return;

      // Alertas futuros que devem ser pré-agendados no sistema operacional:
      const alerts = [
        {
          suffix: '_1d',
          time: subDays(dueDate, 1),
          title: 'FlowBan - Prazo Amanhã',
          body: `Falta 1 dia para o vencimento da tarefa "${title}".`
        },
        {
          suffix: '_1h',
          time: subHours(dueDate, 1),
          title: 'FlowBan - Prazo em 1 Hora',
          body: `Você tem 1 hora para concluir a tarefa "${title}".`
        },
        {
          suffix: '_5m',
          time: subMinutes(dueDate, 5),
          title: 'FlowBan - Vencimento Próximo',
          body: `Faltam 5 minutos para a tarefa "${title}" vencer!`
        },
        {
          suffix: '_due',
          time: dueDate,
          title: 'FlowBan - Tarefa Vencendo Agora',
          body: `Chegou o horário de vencimento da tarefa "${title}"!`
        }
      ];

      const notificationsToSchedule = [];

      for (const alert of alerts) {
        // Ignora se o horário do alerta já passou
        if (isPast(alert.time)) continue;

        const notificationId = this.generateNumericId(cardId + alert.suffix);

        notificationsToSchedule.push({
          id: notificationId,
          title: alert.title,
          body: alert.body,
          schedule: { at: alert.time, allowWhileIdle: true },
          channelId: 'flowban_notifications',
          smallIcon: 'ic_stat_logo',
          iconColor: '#863BFF',
          extra: { cardId, projectId }
        });
      }

      if (notificationsToSchedule.length > 0) {
        await LocalNotifications.schedule({
          notifications: notificationsToSchedule
        });
        console.log(`[Notification] ${notificationsToSchedule.length} alarme(s) pré-agendados em segundo plano para "${title}"`);
      }
    } catch (error) {
      console.warn('Falha ao agendar lembretes em segundo plano:', error);
    }
  }

  /**
   * Schedule a reminder for a task 1 hour before its due date.
   */
  static async scheduleTaskReminder(cardId: string, title: string, dueDate: string | null, projectId?: string): Promise<void> {
    return this.scheduleAllTaskReminders(cardId, title, dueDate, projectId);
  }

  /**
   * Cancel an existing reminder for a task.
   */
  static async cancelTaskReminder(cardId: string): Promise<void> {
    try {
      const suffixes = ['_1d', '_1h', '_5m', '_due', ''];
      const notificationsToCancel = suffixes.map(s => ({
        id: this.generateNumericId(cardId + s)
      }));
      
      await LocalNotifications.cancel({
        notifications: notificationsToCancel
      });
      console.log(`[Notification] Alarmes cancelados para o card: ${cardId}`);
    } catch (error) {
      console.warn('Falha ao cancelar notificação:', error);
    }
  }

  /* ============================================================
     NOVOS MÉTODOS DE NOTIFICAÇÃO (Sistema expandido)
     ============================================================ */

  /**
   * Notificação: Card movido para outra coluna
   */
  static async sendCardMovedNotification(cardId: string, cardTitle: string, destColumn: string, projectName: string, projectId: string, actorId?: string) {
    await this.sendImmediateNotification(
      'FlowBan - Tarefa movida',
      `A tarefa "${cardTitle}" foi movida para a coluna "${destColumn}" no projeto "${projectName}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Prioridade alterada
   */
  static async sendPriorityChangeNotification(cardId: string, cardTitle: string, newPriority: string, projectName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Prioridade alterada',
      `A prioridade da tarefa "${cardTitle}" foi alterada para "${newPriority}" no projeto "${projectName}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Prazo em 24 horas
   */
  static async sendDue24hNotification(cardId: string, cardTitle: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Prazo em 24 horas',
      `Falta 1 dia para o vencimento da tarefa "${cardTitle}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Prazo em 12 horas
   */
  static async sendDue12hNotification(cardId: string, cardTitle: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Prazo em 12 horas',
      `Faltam 12 horas para o vencimento da tarefa "${cardTitle}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Prazo em 2 horas
   */
  static async sendDue2hNotification(cardId: string, cardTitle: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Prazo em 2 horas',
      `Faltam 2 horas para o vencimento da tarefa "${cardTitle}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Tarefa atrasada (overdue)
   */
  static async sendOverdueNotification(cardId: string, cardTitle: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Tarefa atrasada',
      `A tarefa "${cardTitle}" está com o prazo vencido.`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Prazo estendido
   */
  static async sendDueDateExtendedNotification(cardId: string, cardTitle: string, newDueDate: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Prazo estendido',
      `O prazo da tarefa "${cardTitle}" foi alterado para ${newDueDate}.`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Novo membro adicionado ao projeto
   */
  static async sendMemberAddedNotification(memberId: string, memberName: string, projectName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Novo membro',
      `${memberName} foi adicionado ao projeto "${projectName}".`,
      undefined,
      projectId
    );
  }

  /**
   * Notificação: Comentário adicionado em um card
   */
  static async sendCommentAddedNotification(cardId: string, cardTitle: string, commenterName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Novo comentário',
      `${commenterName} comentou na tarefa "${cardTitle}".`,
      cardId,
      projectId
    );
  }

  /**
   * Notificação: Solicitação de acesso aprovada
   */
  static async sendAccessRequestApprovedNotification(userId: string, projectName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Acesso aprovado',
      `Sua solicitação de acesso ao projeto "${projectName}" foi aprovada.`,
      undefined,
      projectId
    );
  }

  /**
   * Notificação: Solicitação de acesso rejeitada
   */
  static async sendAccessRequestRejectedNotification(userId: string, projectName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Acesso rejeitado',
      `Sua solicitação de acesso ao projeto "${projectName}" foi rejeitada.`,
      undefined,
      projectId
    );
  }

  /**
   * Notificação: Limite de projeto gratuito atingido
   */
  static async sendFreeLimitReachedNotification(projectName: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Limite atingido',
      `Você atingiu o limite de projetos gratuitos no projeto "${projectName}".`,
      undefined,
      projectId
    );
  }

  /**
   * Notificação: Falha de sincronização offline
   */
  static async sendOfflineSyncFailedNotification(itemType: string, itemTitle: string, projectId?: string) {
    await this.sendImmediateNotification(
      'FlowBan - Sincronização offline falhou',
      `Não foi possível sincronizar "${itemType}: ${itemTitle}". Tente novamente quando estiver online.`,
      undefined,
      projectId
    );
  }

  /**
   * Notificação: Sub-tarefa concluída
   */
  static async sendSubtaskCompleteNotification(subtaskId: string, subtaskTitle: string, parentCardTitle: string, projectId: string) {
    await this.sendImmediateNotification(
      'FlowBan - Sub-tarefa concluída',
      `A sub-tarefa "${subtaskTitle}" da tarefa "${parentCardTitle}" foi concluída.`,
      subtaskId,
      projectId
    );
  }

  /* ============================================================
     FIM DOS NOVOS MÉTODOS
     ============================================================ */

  /**
   * Registra o ouvinte para quando o usuário tocar na notificação no aplicativo móvel
   */
  static listenForNotificationClicks(onNavigate: (path: string) => void) {
    try {
      LocalNotifications.addListener('localNotificationActionPerformed', async (notificationAction) => {
        const extra = notificationAction.notification?.extra;
        console.log('[Notification] Toque na notificação detectado:', extra);
        if (extra?.projectId && extra?.cardId) {
          onNavigate(`/project/${extra.projectId}?card=${extra.cardId}`);
        } else if (extra?.projectId) {
          onNavigate(`/project/${extra.projectId}`);
        }
      });
    } catch (err) {
      console.warn('Falha ao registrar ouvinte de toques em notificações:', err);
    }
  }

  /**
   * Gera um ID numérico estável a partir da string (UUID)
   */
  private static generateNumericId(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
}
