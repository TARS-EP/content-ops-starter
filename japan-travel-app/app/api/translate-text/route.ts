import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

type Direction = 'ko' | 'ja';

interface TranslateRequest {
  text: string;
  from: Direction;
}

interface TranslateResponse {
  translation: string;
  romaji: string;
}

const MODEL = 'claude-opus-4-7';
const MAX_INPUT_CHARS = 1000;

export async function POST(req: Request) {
  let body: TranslateRequest;
  try {
    body = (await req.json()) as TranslateRequest;
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 });
  }

  const text = (body?.text ?? '').trim();
  const from = body?.from;

  if (!text) {
    return NextResponse.json({ error: '번역할 텍스트를 입력해 주세요.' }, { status: 400 });
  }
  if (from !== 'ko' && from !== 'ja') {
    return NextResponse.json({ error: '번역 방향이 올바르지 않습니다.' }, { status: 400 });
  }
  if (text.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `입력은 최대 ${MAX_INPUT_CHARS}자까지 가능합니다.` },
      { status: 400 }
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: '서버에 API 키가 설정되어 있지 않습니다.' },
      { status: 500 }
    );
  }

  const client = new Anthropic({ apiKey });

  const system =
    'You are a professional Japanese-Korean translator. ' +
    'You MUST respond with ONLY a valid JSON object in the exact shape ' +
    '{"translation":"...","romaji":"..."}. ' +
    'Do not include markdown, code fences, or any commentary.';

  const userPrompt =
    from === 'ko'
      ? `다음 한국어 문장을 자연스러운 일본어로 번역해줘. 반드시 공손한 존댓말(です・ます체)을 사용해. ` +
        `"translation"에는 일본어 번역문(한자/히라가나/카타카나 혼용)을, ` +
        `"romaji"에는 헵번식 로마자 발음(장음은 ō, ū처럼 매크론 표기)을 넣어. ` +
        `JSON 외의 어떤 텍스트도 출력하지 마.\n\n입력: ${text}`
      : `다음 일본어 문장을 자연스럽고 공손한 한국어로 번역해줘. ` +
        `"translation"에는 한국어 번역문을, ` +
        `"romaji"에는 원문 일본어의 헵번식 로마자 발음을 넣어. ` +
        `JSON 외의 어떤 텍스트도 출력하지 마.\n\n입력: ${text}`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1000,
      system,
      messages: [
        { role: 'user', content: userPrompt },
        { role: 'assistant', content: '{' },
      ],
    });

    const rawText = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    // assistant 프리필로 시작한 '{'를 복원한 뒤 JSON 범위만 추출
    const full = '{' + rawText;
    const first = full.indexOf('{');
    const last = full.lastIndexOf('}');
    if (first === -1 || last === -1 || last <= first) {
      return NextResponse.json(
        { error: '모델 응답을 해석하지 못했어요. 잠시 후 다시 시도해 주세요.' },
        { status: 502 }
      );
    }

    const jsonSlice = full.slice(first, last + 1);
    let parsed: Partial<TranslateResponse>;
    try {
      parsed = JSON.parse(jsonSlice) as Partial<TranslateResponse>;
    } catch {
      return NextResponse.json(
        { error: '번역 결과 파싱에 실패했어요. 입력을 조금 바꿔서 다시 시도해 주세요.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      translation: parsed.translation ?? '',
      romaji: parsed.romaji ?? '',
    } satisfies TranslateResponse);
  } catch (err) {
    const message =
      err instanceof Anthropic.APIError
        ? '번역 서비스 호출 중 오류가 발생했어요.'
        : '네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
