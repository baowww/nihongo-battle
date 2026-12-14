import type { JlptLevel, QuestionChoice, QuestionKind, VocabItem } from "../../src/lib/types";

type RawWord = [kanji: string, reading: string, romaji: string, meaningVi: string, pos: string];

const RAW_VOCAB: Record<JlptLevel, RawWord[]> = {
  N5: [
    ["学校", "がっこう", "gakkou", "trường học", "Danh từ"],
    ["先生", "せんせい", "sensei", "giáo viên", "Danh từ"],
    ["学生", "がくせい", "gakusei", "học sinh, sinh viên", "Danh từ"],
    ["友達", "ともだち", "tomodachi", "bạn bè", "Danh từ"],
    ["家族", "かぞく", "kazoku", "gia đình", "Danh từ"],
    ["時間", "じかん", "jikan", "thời gian", "Danh từ"],
    ["今日", "きょう", "kyou", "hôm nay", "Danh từ"],
    ["明日", "あした", "ashita", "ngày mai", "Danh từ"],
    ["昨日", "きのう", "kinou", "hôm qua", "Danh từ"],
    ["毎日", "まいにち", "mainichi", "mỗi ngày", "Danh từ"],
    ["天気", "てんき", "tenki", "thời tiết", "Danh từ"],
    ["電車", "でんしゃ", "densha", "tàu điện", "Danh từ"],
    ["自転車", "じてんしゃ", "jitensha", "xe đạp", "Danh từ"],
    ["病院", "びょういん", "byouin", "bệnh viện", "Danh từ"],
    ["図書館", "としょかん", "toshokan", "thư viện", "Danh từ"],
    ["食べ物", "たべもの", "tabemono", "đồ ăn", "Danh từ"],
    ["飲み物", "のみもの", "nomimono", "đồ uống", "Danh từ"],
    ["食べる", "たべる", "taberu", "ăn", "Động từ"],
    ["飲む", "のむ", "nomu", "uống", "Động từ"],
    ["行く", "いく", "iku", "đi", "Động từ"],
    ["来る", "くる", "kuru", "đến", "Động từ"],
    ["帰る", "かえる", "kaeru", "trở về", "Động từ"],
    ["見る", "みる", "miru", "xem, nhìn", "Động từ"],
    ["聞く", "きく", "kiku", "nghe, hỏi", "Động từ"],
    ["話す", "はなす", "hanasu", "nói chuyện", "Động từ"],
    ["読む", "よむ", "yomu", "đọc", "Động từ"],
    ["書く", "かく", "kaku", "viết", "Động từ"],
    ["買う", "かう", "kau", "mua", "Động từ"],
    ["大きい", "おおきい", "ookii", "to, lớn", "Tính từ -i"],
    ["小さい", "ちいさい", "chiisai", "nhỏ, bé", "Tính từ -i"],
    ["新しい", "あたらしい", "atarashii", "mới", "Tính từ -i"],
    ["古い", "ふるい", "furui", "cũ", "Tính từ -i"],
    ["高い", "たかい", "takai", "cao, đắt", "Tính từ -i"],
    ["安い", "やすい", "yasui", "rẻ", "Tính từ -i"],
    ["難しい", "むずかしい", "muzukashii", "khó", "Tính từ -i"],
    ["楽しい", "たのしい", "tanoshii", "vui vẻ", "Tính từ -i"],
  ],
  N4: [
    ["約束", "やくそく", "yakusoku", "lời hứa, cuộc hẹn", "Danh từ"],
    ["準備", "じゅんび", "junbi", "chuẩn bị", "Danh từ"],
    ["経験", "けいけん", "keiken", "kinh nghiệm", "Danh từ"],
    ["習慣", "しゅうかん", "shuukan", "thói quen, tập quán", "Danh từ"],
    ["計画", "けいかく", "keikaku", "kế hoạch", "Danh từ"],
    ["理由", "りゆう", "riyuu", "lý do", "Danh từ"],
    ["意見", "いけん", "iken", "ý kiến", "Danh từ"],
    ["説明", "せつめい", "setsumei", "giải thích", "Danh từ"],
    ["紹介", "しょうかい", "shoukai", "giới thiệu", "Danh từ"],
    ["案内", "あんない", "annai", "hướng dẫn", "Danh từ"],
    ["予約", "よやく", "yoyaku", "đặt trước", "Danh từ"],
    ["出発", "しゅっぱつ", "shuppatsu", "khởi hành", "Danh từ"],
    ["到着", "とうちゃく", "touchaku", "đến nơi", "Danh từ"],
    ["交通", "こうつう", "koutsuu", "giao thông", "Danh từ"],
    ["事故", "じこ", "jiko", "tai nạn", "Danh từ"],
    ["故障", "こしょう", "koshou", "hỏng hóc", "Danh từ"],
    ["必要", "ひつよう", "hitsuyou", "cần thiết", "Tính từ -na"],
    ["安全", "あんぜん", "anzen", "an toàn", "Tính từ -na"],
    ["危険", "きけん", "kiken", "nguy hiểm", "Tính từ -na"],
    ["丁寧", "ていねい", "teinei", "lịch sự, cẩn thận", "Tính từ -na"],
    ["複雑", "ふくざつ", "fukuzatsu", "phức tạp", "Tính từ -na"],
    ["特別", "とくべつ", "tokubetsu", "đặc biệt", "Tính từ -na"],
    ["選ぶ", "えらぶ", "erabu", "lựa chọn", "Động từ"],
    ["運ぶ", "はこぶ", "hakobu", "vận chuyển, mang vác", "Động từ"],
    ["届ける", "とどける", "todokeru", "giao đến, gửi đến", "Động từ"],
    ["調べる", "しらべる", "shiraberu", "tìm hiểu, tra cứu", "Động từ"],
    ["比べる", "くらべる", "kuraberu", "so sánh", "Động từ"],
    ["続ける", "つづける", "tsuzukeru", "tiếp tục", "Động từ"],
    ["決める", "きめる", "kimeru", "quyết định", "Động từ"],
    ["変える", "かえる", "kaeru", "thay đổi", "Động từ"],
    ["間に合う", "まにあう", "maniau", "kịp giờ", "Động từ"],
    ["間違える", "まちがえる", "machigaeru", "nhầm lẫn", "Động từ"],
  ],
  N3: [
    ["影響", "えいきょう", "eikyou", "ảnh hưởng", "Danh từ"],
    ["結果", "けっか", "kekka", "kết quả", "Danh từ"],
    ["原因", "げんいん", "gen'in", "nguyên nhân", "Danh từ"],
    ["目的", "もくてき", "mokuteki", "mục đích", "Danh từ"],
    ["方法", "ほうほう", "houhou", "phương pháp", "Danh từ"],
    ["確認", "かくにん", "kakunin", "xác nhận", "Danh từ"],
    ["解決", "かいけつ", "kaiketsu", "giải quyết", "Danh từ"],
    ["努力", "どりょく", "doryoku", "nỗ lực", "Danh từ"],
    ["責任", "せきにん", "sekinin", "trách nhiệm", "Danh từ"],
    ["環境", "かんきょう", "kankyou", "môi trường", "Danh từ"],
    ["状況", "じょうきょう", "joukyou", "tình hình, hoàn cảnh", "Danh từ"],
    ["特徴", "とくちょう", "tokuchou", "đặc trưng", "Danh từ"],
    ["表現", "ひょうげん", "hyougen", "biểu đạt, diễn đạt", "Danh từ"],
    ["印象", "いんしょう", "inshou", "ấn tượng", "Danh từ"],
    ["信頼", "しんらい", "shinrai", "tin cậy", "Danh từ"],
    ["協力", "きょうりょく", "kyouryoku", "hợp tác", "Danh từ"],
    ["比較", "ひかく", "hikaku", "so sánh", "Danh từ"],
    ["予測", "よそく", "yosoku", "dự đoán", "Danh từ"],
    ["実現", "じつげん", "jitsugen", "hiện thực hóa", "Danh từ"],
    ["参加", "さんか", "sanka", "tham gia", "Danh từ"],
    ["増える", "ふえる", "fueru", "tăng lên", "Động từ"],
    ["減る", "へる", "heru", "giảm xuống", "Động từ"],
    ["求める", "もとめる", "motomeru", "tìm kiếm, yêu cầu", "Động từ"],
    ["認める", "みとめる", "mitomeru", "công nhận, thừa nhận", "Động từ"],
    ["避ける", "さける", "sakeru", "tránh né", "Động từ"],
    ["支える", "ささえる", "sasaeru", "nâng đỡ, hỗ trợ", "Động từ"],
    ["伝える", "つたえる", "tsutaeru", "truyền đạt", "Động từ"],
    ["諦める", "あきらめる", "akirameru", "từ bỏ", "Động từ"],
    ["具体的", "ぐたいてき", "gutaiteki", "cụ thể", "Tính từ -na"],
    ["積極的", "せっきょくてき", "sekkyokuteki", "tích cực, chủ động", "Tính từ -na"],
    ["確実", "かくじつ", "kakujitsu", "chắc chắn", "Tính từ -na"],
    ["適切", "てきせつ", "tekisetsu", "thích hợp", "Tính từ -na"],
  ],
  N2: [
    ["傾向", "けいこう", "keikou", "xu hướng", "Danh từ"],
    ["対策", "たいさく", "taisaku", "đối sách, biện pháp", "Danh từ"],
    ["構造", "こうぞう", "kouzou", "cấu trúc", "Danh từ"],
    ["現象", "げんしょう", "genshou", "hiện tượng", "Danh từ"],
    ["基準", "きじゅん", "kijun", "tiêu chuẩn, chuẩn mực", "Danh từ"],
    ["根拠", "こんきょ", "konkyo", "căn cứ, cơ sở", "Danh từ"],
    ["把握", "はあく", "haaku", "nắm bắt", "Danh từ"],
    ["維持", "いじ", "iji", "duy trì", "Danh từ"],
    ["改善", "かいぜん", "kaizen", "cải thiện", "Danh từ"],
    ["普及", "ふきゅう", "fukyuu", "phổ cập, lan rộng", "Danh từ"],
    ["矛盾", "むじゅん", "mujun", "mâu thuẫn", "Danh từ"],
    ["前提", "ぜんてい", "zentei", "tiền đề", "Danh từ"],
    ["範囲", "はんい", "han'i", "phạm vi", "Danh từ"],
    ["要素", "ようそ", "youso", "yếu tố", "Danh từ"],
    ["効率", "こうりつ", "kouritsu", "hiệu suất", "Danh từ"],
    ["批判", "ひはん", "hihan", "phê phán, chỉ trích", "Danh từ"],
    ["評価", "ひょうか", "hyouka", "đánh giá", "Danh từ"],
    ["負担", "ふたん", "futan", "gánh nặng", "Danh từ"],
    ["確保", "かくほ", "kakuho", "đảm bảo, giữ vững", "Danh từ"],
    ["検討", "けんとう", "kentou", "xem xét, cân nhắc", "Danh từ"],
    ["補う", "おぎなう", "oginau", "bù đắp, bổ sung", "Động từ"],
    ["伴う", "ともなう", "tomonau", "đi kèm với", "Động từ"],
    ["及ぼす", "およぼす", "oyobosu", "gây ra (ảnh hưởng)", "Động từ"],
    ["捉える", "とらえる", "toraeru", "nắm bắt, hiểu rõ", "Động từ"],
    ["促す", "うながす", "unagasu", "thúc đẩy, hối thúc", "Động từ"],
    ["克服", "こくふく", "kokufuku", "khắc phục, vượt qua", "Danh từ"],
    ["柔軟", "じゅうなん", "juunan", "linh hoạt, mềm dẻo", "Tính từ -na"],
    ["曖昧", "あいまい", "aimai", "mơ hồ, không rõ ràng", "Tính từ -na"],
    ["顕著", "けんちょ", "kencho", "rõ rệt, nổi bật", "Tính từ -na"],
    ["不可欠", "ふかけつ", "fukaketsu", "không thể thiếu", "Tính từ -na"],
    ["妥当", "だとう", "datou", "thỏa đáng, hợp lý", "Tính từ -na"],
    ["慎重", "しんちょう", "shinchou", "thận trọng", "Tính từ -na"],
  ],
  N1: [
    ["概念", "がいねん", "gainen", "khái niệm", "Danh từ"],
    ["本質", "ほんしつ", "honshitsu", "bản chất", "Danh từ"],
    ["経緯", "けいい", "keii", "đầu đuôi, diễn biến", "Danh từ"],
    ["兆候", "ちょうこう", "choukou", "dấu hiệu, triệu chứng", "Danh từ"],
    ["妥協", "だきょう", "dakyou", "thỏa hiệp", "Danh từ"],
    ["葛藤", "かっとう", "kattou", "xung đột nội tâm", "Danh từ"],
    ["洞察", "どうさつ", "dousatsu", "sự thấu hiểu sâu sắc", "Danh từ"],
    ["懸念", "けねん", "kenen", "lo ngại, quan ngại", "Danh từ"],
    ["模索", "もさく", "mosaku", "tìm tòi, dò dẫm", "Danh từ"],
    ["逸脱", "いつだつ", "itsudatsu", "đi chệch, lệch chuẩn", "Danh từ"],
    ["網羅", "もうら", "moura", "bao quát toàn bộ", "Danh từ"],
    ["培う", "つちかう", "tsuchikau", "bồi đắp, vun trồng", "Động từ"],
    ["覆す", "くつがえす", "kutsugaesu", "lật ngược, đảo ngược", "Động từ"],
    ["損なう", "そこなう", "sokonau", "làm tổn hại", "Động từ"],
    ["見極める", "みきわめる", "mikiwameru", "nhìn thấu, xác định rõ", "Động từ"],
    ["踏まえる", "ふまえる", "fumaeru", "dựa trên, căn cứ vào", "Động từ"],
    ["凌ぐ", "しのぐ", "shinogu", "vượt trội hơn, chịu đựng", "Động từ"],
    ["醸し出す", "かもしだす", "kamoshidasu", "tạo nên (bầu không khí)", "Động từ"],
    ["払拭", "ふっしょく", "fusshoku", "xóa tan, gạt bỏ", "Danh từ"],
    ["刷新", "さっしん", "sasshin", "đổi mới toàn diện", "Danh từ"],
    ["陳腐", "ちんぷ", "chinpu", "sáo rỗng, cũ kỹ", "Tính từ -na"],
    ["緻密", "ちみつ", "chimitsu", "tỉ mỉ, tinh vi", "Tính từ -na"],
    ["斬新", "ざんしん", "zanshin", "mới mẻ, đột phá", "Tính từ -na"],
    ["膨大", "ぼうだい", "boudai", "khổng lồ, đồ sộ", "Tính từ -na"],
    ["円滑", "えんかつ", "enkatsu", "trôi chảy, suôn sẻ", "Tính từ -na"],
    ["堅実", "けんじつ", "kenjitsu", "vững chắc, thực tế", "Tính từ -na"],
    ["希薄", "きはく", "kihaku", "mỏng manh, nhạt nhòa", "Tính từ -na"],
    ["顕在化", "けんざいか", "kenzaika", "bộc lộ rõ ra bề mặt", "Danh từ"],
    ["汎用", "はんよう", "han'you", "đa dụng, dùng chung", "Danh từ"],
    ["俯瞰", "ふかん", "fukan", "nhìn bao quát từ trên cao", "Danh từ"],
    ["是正", "ぜせい", "zesei", "chấn chỉnh, sửa sai", "Danh từ"],
    ["抜本的", "ばっぽんてき", "bapponteki", "triệt để, tận gốc", "Tính từ -na"],
  ],
};

export const VOCAB_BY_LEVEL: Record<JlptLevel, VocabItem[]> = (
  Object.keys(RAW_VOCAB) as JlptLevel[]
).reduce(
  (acc, level) => {
    acc[level] = RAW_VOCAB[level].map(([kanji, reading, romaji, meaningVi, pos], idx) => ({
      id: `${level.toLowerCase()}_${idx + 1}`,
      level,
      kanji,
      reading,
      romaji,
      meaningVi,
      pos,
    }));
    return acc;
  },
  {} as Record<JlptLevel, VocabItem[]>
);

export interface ServerQuestion {
  i: number;
  kind: QuestionKind;
  inputMode: "choice" | "text";
  word: VocabItem;
  prompt: string;
  subprompt?: string;
  hint?: string;
  placeholder?: string;
  speakText?: string;
  choices: QuestionChoice[];
  correctId: string;
  correctLabel: string;
  timeLimitMs: number;
}

function normalizeRomaji(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[\s\-_'’`・.。、]/g, "")
    .replace(/ō|ou|oo/g, "o")
    .replace(/ū|uu/g, "u")
    .replace(/ē|ei/g, "e")
    .replace(/ā|aa/g, "a")
    .replace(/ī|ii/g, "i")
    .replace(/shi/g, "si")
    .replace(/chi/g, "ti")
    .replace(/tsu/g, "tu")
    .replace(/fu/g, "hu")
    .replace(/ji/g, "zi");
}

export function isTextAnswerCorrect(word: VocabItem, rawInput: string | null): boolean {
  if (!rawInput) return false;
  const cleaned = rawInput.trim();
  if (!cleaned) return false;

  // Direct Kanji or Hiragana/Katakana match
  if (cleaned === word.reading || cleaned === word.kanji) return true;

  // Flexible Romaji match (accepts gakkou / gakko, sensei / sense, etc.)
  const normInput = normalizeRomaji(cleaned);
  const normTarget = normalizeRomaji(word.romaji);
  if (normInput.length > 0 && normInput === normTarget) return true;

  return false;
}

function buildFillBlankSentence(word: VocabItem): { sentence: string; translationVi: string } {
  const pos = word.pos;
  if (pos === "Động từ") {
    return {
      sentence: `毎日、日本語を勉強しながら「＿＿＿」ことが大切です。`,
      translationVi: `Điền động từ có nghĩa: "${word.meaningVi}"`,
    };
  }
  if (pos === "Tính từ -i") {
    return {
      sentence: `この問題は本当に「＿＿＿」と思います。`,
      translationVi: `Điền tính từ (-i) có nghĩa: "${word.meaningVi}"`,
    };
  }
  if (pos === "Tính từ -na") {
    return {
      sentence: `今の状況では「＿＿＿」な対応が求められています。`,
      translationVi: `Điền tính từ (-na) có nghĩa: "${word.meaningVi}"`,
    };
  }
  // Danh từ
  const templates = [
    `次の会議で「＿＿＿」について話し合いましょう。`,
    `この文章の中で一番重要なのは「＿＿＿」です。`,
    `日本での生活には「＿＿＿」がとても役に立ちます。`,
  ];
  const tpl = templates[word.kanji.length % templates.length];
  return {
    sentence: tpl,
    translationVi: `Điền danh từ có nghĩa: "${word.meaningVi}"`,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateMatchQuestions(level: JlptLevel, count = 15): ServerQuestion[] {
  const pool = VOCAB_BY_LEVEL[level] ?? VOCAB_BY_LEVEL.N5;
  const selected = shuffle(pool).slice(0, Math.min(count, pool.length));

  // Balanced mix of all 6 question types
  const pattern: QuestionKind[] = [
    "ja-vi",
    "fill-blank",
    "type-reading",
    "vi-ja",
    "reading",
    "listening",
  ];

  return selected.map((word, i) => {
    let kind: QuestionKind = pattern[i % pattern.length];
    if (kind === "reading" && word.kanji === word.reading) {
      kind = "ja-vi";
    }

    const distractors: VocabItem[] = [];
    const usedValues = new Set<string>();
    const keyOf = (w: VocabItem) =>
      kind === "ja-vi" || kind === "listening"
        ? w.meaningVi
        : kind === "vi-ja" || kind === "fill-blank"
          ? w.kanji
          : w.reading;

    usedValues.add(keyOf(word));
    for (const candidate of shuffle(pool)) {
      if (candidate.id === word.id) continue;
      // Prefer same part of speech for fill-blank distractors
      if (kind === "fill-blank" && candidate.pos !== word.pos) continue;
      const val = keyOf(candidate);
      if (usedValues.has(val)) continue;
      usedValues.add(val);
      distractors.push(candidate);
      if (distractors.length === 3) break;
    }
    // Top up if not enough same-POS words
    if (distractors.length < 3) {
      for (const candidate of shuffle(pool)) {
        if (candidate.id === word.id) continue;
        const val = keyOf(candidate);
        if (usedValues.has(val)) continue;
        usedValues.add(val);
        distractors.push(candidate);
        if (distractors.length === 3) break;
      }
    }

    const optionWords = shuffle([word, ...distractors]);

    let inputMode: "choice" | "text" = "choice";
    let prompt = "";
    let subprompt: string | undefined;
    let hint: string | undefined;
    let placeholder: string | undefined;
    let speakText: string | undefined;
    let choices: QuestionChoice[] = [];
    let correctLabel = word.meaningVi;
    let timeLimitMs = 10_000;

    if (kind === "ja-vi") {
      prompt = word.kanji;
      subprompt = word.kanji !== word.reading ? `${word.reading} · ${word.pos}` : word.pos;
      choices = optionWords.map((w) => ({
        id: w.id,
        label: w.meaningVi,
      }));
      correctLabel = word.meaningVi;
    } else if (kind === "vi-ja") {
      prompt = word.meaningVi;
      subprompt = word.pos;
      choices = optionWords.map((w) => ({
        id: w.id,
        label: w.kanji,
        sublabel: w.kanji !== w.reading ? w.reading : undefined,
      }));
      correctLabel = `${word.kanji} (${word.reading})`;
    } else if (kind === "reading") {
      prompt = word.kanji;
      subprompt = `Chọn cách đọc Hiragana (${word.pos})`;
      choices = optionWords.map((w) => ({
        id: w.id,
        label: w.reading,
      }));
      correctLabel = word.reading;
    } else if (kind === "fill-blank") {
      const fb = buildFillBlankSentence(word);
      prompt = fb.sentence;
      subprompt = fb.translationVi;
      choices = optionWords.map((w) => ({
        id: w.id,
        label: w.kanji,
        sublabel: w.kanji !== w.reading ? w.reading : undefined,
      }));
      correctLabel = `${word.kanji} (${word.reading})`;
      timeLimitMs = 12_000;
    } else if (kind === "type-reading") {
      inputMode = "text";
      prompt = word.kanji;
      subprompt = `Nghĩa: ${word.meaningVi} (${word.pos})`;
      hint = `Gợi ý: ${word.reading.length} chữ Hiragana · bắt đầu bằng "${word.romaji.slice(0, 2)}..."`;
      placeholder = "Gõ Hiragana hoặc Romaji (VD: gakkou)...";
      choices = [];
      correctLabel = `${word.reading} / ${word.romaji}`;
      timeLimitMs = 14_000;
    } else {
      // listening
      prompt = "Nghe từ tiếng Nhật và chọn nghĩa đúng";
      subprompt = `${word.pos} · Bấm nút loa (hoặc phím R) để nghe lại`;
      speakText = word.reading;
      choices = optionWords.map((w) => ({
        id: w.id,
        label: w.meaningVi,
      }));
      correctLabel = word.meaningVi;
      timeLimitMs = 12_000;
    }

    return {
      i,
      kind,
      inputMode,
      word,
      prompt,
      subprompt,
      hint,
      placeholder,
      speakText,
      choices,
      correctId: word.id,
      correctLabel,
      timeLimitMs,
    };
  });
}
