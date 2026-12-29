-- Expandir ENUM de tipos de notificação com novos tipos
DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'card_move';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'subtask_complete';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'priority_change';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'due_24h';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'due_12h';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'due_2h';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'overdue';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'due_extended';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'member_added';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'comment_added';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'access_request_approved';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'access_request_rejected';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'weekly_summary';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'free_limit_reached';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'offline_sync_failed';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Índice para consultas mais rápidas por usuário e não lidas
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);

-- ============================================================
-- TRIGGER: Card movido para outra coluna
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification_on_card_move()
RETURNS trigger AS $$
DECLARE
    v_project_name TEXT;
    v_column_name TEXT;
    v_actor_name TEXT;
    v_card_owner UUID;
BEGIN
    -- Buscar nome do projeto
    SELECT p.name INTO v_project_name
    FROM projects p
    WHERE p.id = NEW.project_id;

    -- Buscar nome da coluna destino
    SELECT c.title INTO v_column_name
    FROM columns c
    WHERE c.id = NEW.column_id;

    -- Buscar nome de quem moveu
    SELECT name INTO v_actor_name FROM profiles WHERE id = auth.uid();

    IF v_actor_name IS NULL OR v_actor_name = '' THEN
        v_actor_name := 'Alguém';
    END IF;

    -- Buscar dono do card para notificá-lo (se não for quem moveu)
    SELECT user_id INTO v_card_owner FROM card_assignees WHERE card_id = NEW.id LIMIT 1;
    IF v_card_owner IS NULL THEN
        SELECT created_by INTO v_card_owner FROM cards WHERE id = NEW.id;
    END IF;

    -- Se há um dono diferente de quem moveu, notifica
    IF v_card_owner IS NOT NULL AND v_card_owner <> auth.uid() THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            v_card_owner,
            auth.uid(),
            NEW.project_id,
            'card_move',
            'Tarefa movida',
            v_actor_name || ' moveu a tarefa "' || NEW.title || '" para a coluna "' || COALESCE(v_column_name, '') || '" no projeto "' || v_project_name || '".',
            '/project/' || NEW.project_id
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_card_move_notification ON cards;
CREATE TRIGGER on_card_move_notification
  AFTER UPDATE OF column_id ON cards
  FOR EACH ROW
  WHEN (OLD.column_id IS DISTINCT FROM NEW.column_id)
  EXECUTE PROCEDURE create_notification_on_card_move();

-- ============================================================
-- TRIGGER: Prioridade alterada
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification_on_priority_change()
RETURNS trigger AS $$
DECLARE
    v_project_name TEXT;
    v_actor_name TEXT;
    v_card_owner UUID;
BEGIN
    SELECT p.name INTO v_project_name
    FROM projects p
    WHERE p.id = NEW.project_id;

    SELECT name INTO v_actor_name FROM profiles WHERE id = auth.uid();
    IF v_actor_name IS NULL OR v_actor_name = '' THEN
        v_actor_name := 'Alguém';
    END IF;

    SELECT user_id INTO v_card_owner FROM card_assignees WHERE card_id = NEW.id LIMIT 1;
    IF v_card_owner IS NULL THEN
        SELECT created_by INTO v_card_owner FROM cards WHERE id = NEW.id;
    END IF;

    IF v_card_owner IS NOT NULL AND v_card_owner <> auth.uid() THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            v_card_owner,
            auth.uid(),
            NEW.project_id,
            'priority_change',
            'Prioridade alterada',
            v_actor_name || ' alterou a prioridade da tarefa "' || NEW.title || '" para "' || NEW.priority || '" no projeto "' || v_project_name || '".',
            '/project/' || NEW.project_id
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_priority_change_notification ON cards;
CREATE TRIGGER on_priority_change_notification
  AFTER UPDATE OF priority ON cards
  FOR EACH ROW
  WHEN (OLD.priority IS DISTINCT FROM NEW.priority)
  EXECUTE PROCEDURE create_notification_on_priority_change();

-- ============================================================
-- TRIGGER: Novo membro adicionado ao projeto
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification_on_member_added()
RETURNS trigger AS $$
DECLARE
    v_project_name TEXT;
    v_actor_name TEXT;
    v_member_name TEXT;
BEGIN
    SELECT p.name INTO v_project_name
    FROM projects p
    WHERE p.id = NEW.project_id;

    SELECT name INTO v_actor_name FROM profiles WHERE id = auth.uid();
    IF v_actor_name IS NULL OR v_actor_name = '' THEN
        v_actor_name := 'Alguém';
    END IF;

    SELECT name INTO v_member_name FROM profiles WHERE id = NEW.user_id;
    IF v_member_name IS NULL OR v_member_name = '' THEN
        v_member_name := 'Novo membro';
    END IF;

    -- Notificar o próprio membro adicionado (se não for quem adicionou)
    IF NEW.user_id <> auth.uid() THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            NEW.user_id,
            auth.uid(),
            NEW.project_id,
            'member_added',
            'Você foi adicionado a um projeto',
            v_actor_name || ' adicionou você ao projeto "' || v_project_name || '".',
            '/project/' || NEW.project_id
        );
    END IF;

    -- Notificar o dono do projeto (se não for quem adicionou)
    IF (SELECT owner_id FROM projects WHERE id = NEW.project_id) <> auth.uid() THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            (SELECT owner_id FROM projects WHERE id = NEW.project_id),
            auth.uid(),
            NEW.project_id,
            'member_added',
            'Novo membro no projeto',
            v_member_name || ' foi adicionado ao projeto "' || v_project_name || '" por ' || v_actor_name || '.',
            '/project/' || NEW.project_id
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_member_added_notification ON project_members;
CREATE TRIGGER on_member_added_notification
  AFTER INSERT ON project_members
  FOR EACH ROW
  EXECUTE PROCEDURE create_notification_on_member_added();

-- ============================================================
-- TRIGGER: Comentário adicionado em um card
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification_on_comment_added()
RETURNS trigger AS $$
DECLARE
    v_project_name TEXT;
    v_card_title TEXT;
    v_actor_name TEXT;
    v_card_owner UUID;
BEGIN
    SELECT p.name INTO v_project_name
    FROM projects p
    WHERE p.id = NEW.project_id;

    SELECT c.title INTO v_card_title
    FROM cards c
    WHERE c.id = NEW.card_id;

    SELECT name INTO v_actor_name FROM profiles WHERE id = auth.uid();
    IF v_actor_name IS NULL OR v_actor_name = '' THEN
        v_actor_name := 'Alguém';
    END IF;

    -- Notificar dono/responsável do card (se não for quem comentou)
    SELECT user_id INTO v_card_owner FROM card_assignees WHERE card_id = NEW.card_id LIMIT 1;
    IF v_card_owner IS NULL THEN
        SELECT created_by INTO v_card_owner FROM cards WHERE id = NEW.card_id;
    END IF;

    IF v_card_owner IS NOT NULL AND v_card_owner <> auth.uid() THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            v_card_owner,
            auth.uid(),
            NEW.project_id,
            'comment_added',
            'Novo comentário',
            v_actor_name || ' comentou na tarefa "' || v_card_title || '" no projeto "' || v_project_name || '".',
            '/project/' || NEW.project_id || '?card=' || NEW.card_id
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_comment_added_notification ON card_comments;
CREATE TRIGGER on_comment_added_notification
  AFTER INSERT ON card_comments
  FOR EACH ROW
  EXECUTE PROCEDURE create_notification_on_comment_added();

-- ============================================================
-- TRIGGER: Solicitação de acesso aprovada/rejeitada
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification_on_access_request_result()
RETURNS trigger AS $$
DECLARE
    v_project_name TEXT;
    v_actor_name TEXT;
    v_requester_name TEXT;
BEGIN
    -- Só notificar se o status mudou para approved ou rejected
    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;

    SELECT p.name INTO v_project_name
    FROM projects p
    WHERE p.id = NEW.project_id;

    SELECT name INTO v_actor_name FROM profiles WHERE id = auth.uid();
    IF v_actor_name IS NULL OR v_actor_name = '' THEN
        v_actor_name := 'Alguém';
    END IF;

    SELECT name INTO v_requester_name FROM profiles WHERE id = NEW.user_id;
    IF v_requester_name IS NULL OR v_requester_name = '' THEN
        v_requester_name := 'Usuário';
    END IF;

    IF NEW.status = 'approved' THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            NEW.user_id,
            auth.uid(),
            NEW.project_id,
            'access_request_approved',
            'Acesso aprovado',
            'Sua solicitação de acesso ao projeto "' || v_project_name || '" foi aprovada por ' || v_actor_name || '.',
            '/project/' || NEW.project_id
        );
    ELSIF NEW.status = 'rejected' THEN
        INSERT INTO notifications (user_id, actor_id, project_id, type, title, message, link)
        VALUES (
            NEW.user_id,
            auth.uid(),
            NEW.project_id,
            'access_request_rejected',
            'Acesso rejeitado',
            'Sua solicitação de acesso ao projeto "' || v_project_name || '" foi rejeitada por ' || v_actor_name || '.',
            '/project/' || NEW.project_id
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_access_request_result_notification ON project_access_requests;
CREATE TRIGGER on_access_request_result_notification
  AFTER UPDATE OF status ON project_access_requests
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status IN ('approved', 'rejected'))
  EXECUTE PROCEDURE create_notification_on_access_request_result();

-- ============================================================
-- Adicionar novas tabelas ao Realtime (se ainda não estiverem)
-- ============================================================
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE cards;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE project_members;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE card_comments;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE project_access_requests;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Comentários para documentar os novos tipos
COMMENT ON TYPE notification_type IS 'Tipos de notificação: project_invite, mention, system, card_move, subtask_complete, priority_change, due_24h, due_12h, due_2h, overdue, due_extended, member_added, comment_added, access_request_approved, access_request_rejected, weekly_summary, free_limit_reached, offline_sync_failed';
