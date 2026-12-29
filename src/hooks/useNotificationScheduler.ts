import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationService } from '@/services/notifications/notificationService';
import { useNotifications } from './useNotifications';

export function useNotificationScheduler() {
  const { user } = useAuth();
  const { notifyDue24h, notifyDue12h, notifyDue2h, notifyOverdue, notifyDueDateExtended } = useNotifications();
  const processedCardsRef = useRef<Set<string>>(new Set());
  const overdueAlertedRef = useRef<Set<string>>(new Set());
  const dueDateCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    if (!user) return;

    const checkDeadlines = async () => {
      // Check if notifications are enabled
      const enabled = localStorage.getItem('flowban_notifications_enabled') === 'true';
      if (!enabled) return;

      try {
        // Get all user's projects
        const { data: projectsData, error: projError } = await supabase
          .from('projects')
          .select('id');

        if (projError || !projectsData || projectsData.length === 0) return;
        const projectIds = projectsData.map(p => p.id);

        // Fetch columns to filter out completed ones
        const { data: columnsData } = await supabase
          .from('columns')
          .select('id, is_completed')
          .in('project_id', projectIds);

        const completedColumnIds = new Set(
          columnsData?.filter(col => col.is_completed).map(col => col.id) || []
        );

        // Fetch all cards
        const { data: cardsData, error: cardsError } = await supabase
          .from('cards')
          .select('id, title, due_date, column_id, priority, project_id, updated_at')
          .in('project_id', projectIds);

        if (cardsError || !cardsData) return;

        const activeCards = cardsData.filter(card => !completedColumnIds.has(card.column_id));
        const now = new Date();

        for (const card of activeCards) {
          if (!card.due_date) continue;

          const due = new Date(card.due_date);
          if (isNaN(due.getTime())) continue;

          const diffMs = due.getTime() - now.getTime();
          const diffHours = diffMs / (1000 * 60 * 60);

          // --- 24 horas antes ---
          if (diffHours > 23 && diffHours <= 25) {
            const key = `due_24h_${card.id}`;
            if (!processedCardsRef.current.has(key)) {
              await notifyDue24h(card.id, card.title, card.project_id);
              processedCardsRef.current.add(key);
            }
          }

          // --- 12 horas antes ---
          if (diffHours > 11 && diffHours <= 13) {
            const key = `due_12h_${card.id}`;
            if (!processedCardsRef.current.has(key)) {
              await notifyDue12h(card.id, card.title, card.project_id);
              processedCardsRef.current.add(key);
            }
          }

          // --- 2 horas antes ---
          if (diffHours > 1 && diffHours <= 3) {
            const key = `due_2h_${card.id}`;
            if (!processedCardsRef.current.has(key)) {
              await notifyDue2h(card.id, card.title, card.project_id);
              processedCardsRef.current.add(key);
            }
          }

          // --- Vencendo agora (até 30 min antes ou depois) ---
          if (diffHours >= -0.5 && diffHours <= 0.5) {
            const key = `due_now_${card.id}`;
            if (!processedCardsRef.current.has(key)) {
              await NotificationService.scheduleAllTaskReminders(card.id, card.title, card.due_date, card.project_id);
              processedCardsRef.current.add(key);
            }
          }

          // --- Atrasado (overdue) ---
          if (diffMs < 0) {
            const absHours = Math.abs(diffHours);
            // Alerta de atrasado uma vez por dia (a cada 24h)
            const key = `overdue_${card.id}`;
            const lastAlertStr = localStorage.getItem(`last_overdue_${card.id}`);
            const lastAlert = lastAlertStr ? new Date(lastAlertStr) : null;
            const dayHasPassed = !lastAlert || (now.getTime() - lastAlert.getTime() > 24 * 60 * 60 * 1000);

            if (dayHasPassed && !overdueAlertedRef.current.has(card.id)) {
              await notifyOverdue(card.id, card.title, card.project_id);
              localStorage.setItem(`last_overdue_${card.id}`, now.toISOString());
              overdueAlertedRef.current.add(card.id);
            }
          }

          // --- Detectar prazo estendido (due_date mudou para uma data futura) ---
          const cachedDue = dueDateCacheRef.current.get(card.id);
          if (cachedDue && cachedDue !== card.due_date) {
            const newDue = new Date(card.due_date);
            const newDueMs = newDue.getTime() - now.getTime();
            // Se a nova data é no futuro (pelo menos 1 dia), notifica extensão
            if (newDueMs > 24 * 60 * 60 * 1000) {
              const key = `due_extended_${card.id}`;
              if (!processedCardsRef.current.has(key)) {
                const formattedDate = newDue.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                await notifyDueDateExtended(card.id, card.title, formattedDate, card.project_id);
                processedCardsRef.current.add(key);
              }
            }
          }
          dueDateCacheRef.current.set(card.id, card.due_date);
        }

        // Limpar cache de cards que não existem mais
        const currentCardIds = new Set(activeCards.map(c => c.id));
        for (const key of processedCardsRef.current.keys()) {
          const cardId = key.split('_').slice(1).join('_');
          if (!currentCardIds.has(cardId)) {
            processedCardsRef.current.delete(key);
          }
        }

      } catch (err) {
        console.error('[NotificationScheduler] Error checking deadlines:', err);
      }
    };

    // Run immediately on load, and then every 60 seconds
    checkDeadlines();
    const interval = setInterval(checkDeadlines, 60000);

    return () => clearInterval(interval);
  }, [user, notifyDue24h, notifyDue12h, notifyDue2h, notifyOverdue, notifyDueDateExtended]);
}
