import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

type AllowedMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
const ALLOWED: readonly AllowedMediaType[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

interface ImageRequest {
  imageBase64: string;
  mediaType: AllowedMediaType;
}

interface ImageResponse {
  original: string;
  translation: string;
  romaji: string;
  context: string;
}

const MODEL = 'claude-opus-4-7';
const MAX_BASE64_LEN = 10_000_000;

export async function POST(req: Request) {
  let body: ImageRequest;
  try {
    body = (await req.json()) as ImageRequest;
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 });
  }

  const imageBase64 = body?.imageBase64 ?? '';
  const mediaType = body?.mediaType;

  if (!imageBase64) {
    return NextResponse.json({ error: '이미지를 첨부해 주세요.' }, { status: 400 });
  }
  if (!mediaType || !ALLOWED.includes(mediaType)) {
    return NextResponse.json(
      { error: '지원하지 않는 이미지 형식이에요. (JPEG, PNG, GIF, WEBP)' },
      { status: 400 }
    );
  }
  if (imageBase64.length > MAX_BASE64_LEN) {
    return NextResponse.json(
      { error: '이미지 용량이 너무 커요. 더 작은 이미지를 사용해 주세요.' },
      { status: 413 }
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
    'You are a Japanese-to-Korean OCR translator. ' +
    'Given an image, extract all visible Japanese text (including signs, menus, product labels), ' +
    'then translate to natural polite Korean. ' +
    'You MUST respond with ONLY a valid JSON object in the exact shape ' +
    '{"original":"...","translation":"...","romaji":"...","context":"..."}. ' +
    'Do not include markdown, code fences, or any commentary.';

  const ocrPrompt =
    '이 이미지에서 일본어 텍스트를 모두 찾아서 아래 JSON 형식으로만 응답해 줘.\n' +
    '- "original": 이미지에 보이는 일본어 원문 (여러 줄이면 \\n으로 구분)\n' +
    '- "translation": 자연스럽고 공손한 한국어 번역\n' +
    '- "romaji": 헵번식 로마자 발음 (장음은 ō, ū 등 매크론 표기)\n' +
    '- "context": 이 이미지가 어떤 상황/장소인지 한국어 한 문장 (예: "이자카야 메뉴판", "역 안내판")\n' +
    '만약 일본어 텍스트가 전혀 보이지 않으면 original/translation/romaji를 빈 문자열로 두고, ' +
    'context에 그 이유를 한국어로 설명해 줘. JSON 이외의 어떤 텍스트도 출력하지 마.';

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType,
                data: imageBase64,
              },
            },
            { type: 'text', text: ocrPrompt },
          ],
        },
        { role: 'assistant', content: '{' },
      ],
    });

    const rawText = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    const full = '{' + rawText;
    const first = full.indexOf('{');
    const last = full.lastIndexOf('}');

    if (first !== -1 && last !== -1 && last > first) {
      try {
        const parsed = JSON.parse(full.slice(first, last + 1)) as Partial<ImageResponse>;
        return NextResponse.json({
          original: parsed.original ?? '',
          translation: parsed.translation ?? '',
          romaji: parsed.romaji ?? '',
          context: parsed.context ?? '',
        } satisfies ImageResponse);
      } catch {
        // fall through to raw fallback
      }
    }

    // 파싱 실패 fallback: 원문 그대로 노출하고 경고 남기기
    return NextResponse.json({
      original: '',
      translation: rawText.trim(),
      romaji: '',
      context: '모델 응답을 JSON으로 해석하지 못해 원문을 그대로 표시했어요.',
    } satisfies ImageResponse);
  } catch (err) {
    const message =
      err instanceof Anthropic.APIError
        ? '이미지 번역 서비스 호출 중 오류가 발생했어요.'
        : '네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
