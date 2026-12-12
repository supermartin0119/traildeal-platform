import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Cloudflare Workers 배포 설정 (OpenNext). 증분 캐시(R2)는 아직 쓰지 않는다:
// 페이지는 빌드 때 만들어진 정적 결과를 쓰고, 매물은 브라우저가 Supabase에서 직접 읽는다.
export default defineCloudflareConfig({});
