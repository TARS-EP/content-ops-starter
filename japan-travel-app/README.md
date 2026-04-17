# 일본 여행 도우미 (Japan Travel Helper)

Claude Opus 4.7를 활용한 모바일 우선 일본 여행 도우미 웹앱입니다.
한국어 ↔ 일본어 실시간 번역, 회화 가이드(카페·음식점·교통·쇼핑·숙박·긴급), 이미지 OCR 번역(메뉴판·간판 사진)을 지원합니다.

## 기술 스택

- Next.js 14.2 (App Router, Pages Router 미사용)
- TypeScript (strict)
- Tailwind CSS 3.4 + Pretendard Variable
- `@anthropic-ai/sdk` · 모델 `claude-opus-4-7`
- Netlify (`@netlify/plugin-nextjs`)

## 보안 경고

- `ANTHROPIC_API_KEY`는 **절대** 클라이언트에 노출되면 안 됩니다.
- 모든 API 호출은 `/app/api/translate-text/route.ts`, `/app/api/translate-image/route.ts` 서버 라우트에서만 이뤄집니다.
- `NEXT_PUBLIC_` 프리픽스가 붙은 환경변수에는 절대로 API 키를 넣지 마세요.
- `.env`, `.env.local`은 `.gitignore`로 이미 제외됩니다.

## 로컬 실행

```bash
cd japan-travel-app
cp .env.example .env.local
# .env.local을 열어 ANTHROPIC_API_KEY=sk-ant-... 형식으로 실제 키 입력

npm install
npm run dev
# → http://localhost:3000
```

### 테스트 체크리스트

- **회화 탭**: 검색(한/일/로마자), 카테고리 이동, 즐겨찾기 별표 → 새로고침 후에도 유지되는지 확인
- **번역 탭**: "안녕하세요" 입력 → 0.7초 뒤 "こんにちは" + 로마자 출력, 스왑 버튼 동작
- **카메라 탭**: 데스크톱에서는 앨범 선택 버튼으로 이미지 업로드 → "AI로 번역하기" → 원문·번역·상황 카드 확인

## 파일 구조

```
japan-travel-app/
├── app/
│   ├── api/
│   │   ├── translate-text/route.ts   # 한↔일 텍스트 번역 (Opus 4.7)
│   │   └── translate-image/route.ts  # 이미지 OCR + 번역 (Opus 4.7 Vision)
│   ├── components/
│   │   ├── JapanTravelApp.tsx        # 3탭 메인 UI ('use client')
│   │   └── phrasesData.ts            # 59개 회화 + 타입
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── public/
│   └── favicon.svg
├── .env.example
├── .gitignore
├── netlify.toml                      # (서브디렉토리 참조용)
├── next.config.mjs
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

> 실제 Netlify 빌드는 **리포 루트의 `netlify.toml`** (base = "japan-travel-app") 설정을 사용합니다.

## Netlify 배포 가이드 (6단계)

1. **GitHub 저장소 푸시**
   ```bash
   git push -u origin claude/japan-travel-app-UEpf8
   ```
2. **Anthropic API Key 발급**: <https://console.anthropic.com> → API Keys → Create Key → `sk-ant-...` 복사
3. **Netlify → Import existing project**: GitHub 계정 연결 → 해당 레포 선택 → 브랜치 `claude/japan-travel-app-UEpf8` (또는 머지 후 `main`) 선택. 루트 `netlify.toml`이 자동 인식되어 `base = "japan-travel-app"`로 빌드됩니다.
4. **Environment variables**: Site configuration → Environment variables → Add variable
   - Key: `ANTHROPIC_API_KEY`
   - Value: 2단계에서 발급한 키
   - Scopes: **Production / Preview / Branch** 모두 체크
5. **Deploys → Trigger deploy → Clear cache and deploy site** 로 재배포
6. **(선택) 커스텀 도메인**: Domain management → Add custom domain → DNS 설정

## Claude Opus 4.7 비용 추정

| 항목 | 가격 (2025년 기준, 변동 가능) | 비고 |
|---|---|---|
| 텍스트 번역 1회 (~200 토큰 in + 150 out) | 약 **$0.005 ~ $0.01** | 짧은 문장은 더 저렴 |
| 이미지 번역 1회 (1200px JPEG + 2000 토큰 out) | 약 **$0.02 ~ $0.05** | 이미지 토큰 포함 |
| 하루 100회 사용 시 | 약 **$1 ~ $3** | |

> 정확한 단가는 Anthropic 공식 pricing 페이지에서 확인하세요. 비용 보호를 위해 Anthropic 콘솔에서 월별 사용량 한도(spend limit)를 설정하는 것을 권장합니다.

## 모바일 UX 참고

- 카메라 버튼은 `<input capture="environment">`로 모바일 후면 카메라를 직접 호출합니다 (iOS Safari / Android Chrome 모두 지원).
- 이미지는 업로드 전 Canvas로 최대 1200px, JPEG 0.85 품질로 리사이즈되어 전송량이 최소화됩니다.
- 일본어 음성 듣기는 Web Speech API (`speechSynthesis`)를 사용하므로 인터넷 연결 없이도 작동합니다.

## 라이선스

Private use.
