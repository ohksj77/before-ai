-- 자유 입력 한마디 → 미리 정한 자랑 문구 키. 기존 글은 기본 문구로 옮긴다.
ALTER TABLE "posts" RENAME COLUMN "message" TO "phrase";--> statement-breakpoint
UPDATE "posts" SET "phrase" = 'any.handmade';--> statement-breakpoint
-- 사용자 텍스트가 없어졌으므로 신고 기능 제거 (관리자 숨김은 유지)
DROP TABLE "post_reports";--> statement-breakpoint
ALTER TABLE "posts" DROP COLUMN "report_count";
