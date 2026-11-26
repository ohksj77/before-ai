-- Supabase 는 public 스키마 테이블을 anon/authenticated 역할로 REST(PostgREST) 노출한다.
-- 이 앱은 서버에서 DB 소유자(postgres) 연결로만 접근하므로, RLS 를 켜고 정책을 두지 않아
-- REST 경로를 전면 차단한다. (테이블 소유자는 RLS 를 우회하므로 앱 동작에는 영향 없음)
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "post_likes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
