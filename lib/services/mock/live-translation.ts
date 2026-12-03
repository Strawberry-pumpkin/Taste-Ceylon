import type { LiveTranslation } from "../live-translation";

type ScriptLine = { si: string; translations: Readonly<Record<string, string>> };

// Scripted sample captions. The first line comes from the design.
// TODO(product): sample text only; have native speakers check it before showing it to anyone.
const SCRIPTS: Readonly<Record<string, readonly ScriptLine[]>> = {
  "sour-fish-curry": [
    {
      si: "සුබ උදෑසනක් හැමෝටම! අද අපි මාළු ඇඹුල් තියල් හදමු.",
      translations: {
        en: "Good morning, everyone! Today we’re making fish ambul thiyal.",
        fr: "Bonjour à tous ! Aujourd’hui, nous préparons un ambul thiyal de poisson.",
        de: "Guten Morgen zusammen! Heute kochen wir Fisch-Ambul-Thiyal.",
        es: "¡Buenos días a todos! Hoy vamos a preparar ambul thiyal de pescado.",
        it: "Buongiorno a tutti! Oggi prepariamo l’ambul thiyal di pesce.",
        ja: "皆さん、おはようございます！今日は魚のアンブル・ティヤルを作ります。",
        zh: "大家早上好！今天我们来做鱼肉 ambul thiyal。",
        ko: "여러분, 좋은 아침이에요! 오늘은 생선 암불 티얄을 만들어 볼게요.",
        ta: "அனைவருக்கும் காலை வணக்கம்! இன்று நாம் மீன் அம்புல் தியல் செய்யப் போகிறோம்.",
        hi: "सभी को सुप्रभात! आज हम मछली अंबुल तियल बनाएँगे।",
        ru: "Всем доброе утро! Сегодня мы готовим рыбный амбул тиял.",
        ar: "صباح الخير جميعاً! اليوم سنحضّر سمك أمبول ثيال.",
      },
    },
    {
      si: "මුලින්ම ගොරකා උණු වතුරේ පොඟවා ගන්න.",
      translations: {
        en: "First, soak the goraka in warm water.",
        fr: "D’abord, faites tremper le goraka dans de l’eau tiède.",
        de: "Weicht zuerst das Goraka in warmem Wasser ein.",
        es: "Primero, remojen el goraka en agua tibia.",
        it: "Per prima cosa, mettete il goraka in ammollo in acqua tiepida.",
        ja: "まず、ゴラカをぬるま湯に浸します。",
        zh: "首先，把 goraka 泡在温水里。",
        ko: "먼저 고라카를 따뜻한 물에 불려 주세요.",
        ta: "முதலில் கொறுக்காய்ப்புளியை வெதுவெதுப்பான நீரில் ஊற வையுங்கள்.",
        hi: "सबसे पहले गोरका को गुनगुने पानी में भिगो दें।",
        ru: "Сначала замочите гораку в тёплой воде.",
        ar: "أولاً، انقعوا الغوراكا في ماء دافئ.",
      },
    },
    {
      si: "දැන් ගම්මිරිස් සහ මිරිස් කුඩු මාළු සමඟ හොඳින් කලවම් කරන්න.",
      translations: {
        en: "Now mix the pepper and chilli powder well with the fish.",
        fr: "Mélangez bien le poivre et le piment en poudre avec le poisson.",
        de: "Vermischt jetzt Pfeffer und Chilipulver gut mit dem Fisch.",
        es: "Ahora mezclen bien la pimienta y el chile en polvo con el pescado.",
        it: "Ora mescolate bene il pepe e il peperoncino in polvere con il pesce.",
        ja: "次に、こしょうとチリパウダーを魚によく混ぜます。",
        zh: "现在把胡椒粉和辣椒粉与鱼拌匀。",
        ko: "이제 후추와 고춧가루를 생선에 골고루 버무려 주세요.",
        ta: "இப்போது மிளகு மற்றும் மிளகாய்த் தூளை மீனுடன் நன்றாகக் கலக்கவும்.",
        hi: "अब काली मिर्च और मिर्च पाउडर को मछली में अच्छी तरह मिलाएँ।",
        ru: "Теперь хорошо смешайте перец и порошок чили с рыбой.",
        ar: "الآن اخلطوا الفلفل ومسحوق الفلفل الحار جيداً مع السمك.",
      },
    },
  ],
};

const LINE_EVERY_MS = 8000;
const CLASS_OFFSET_MS = (12 * 60 + 35) * 1000;

/** When each class's script started, so changing language keeps the same position. */
const startedAt = new Map<string, number>();

/** Only classes with a script speak; the others stay quiet. */
export const mockLiveTranslation: LiveTranslation = {
  subscribe(classId, lang, onCaption) {
    const script = SCRIPTS[classId] ?? [];
    const start = startedAt.get(classId) ?? Date.now();
    startedAt.set(classId, start);

    const timers = script.map((line, index) =>
      setTimeout(
        () => {
          const shared = {
            id: `${classId}-${index}`,
            final: true,
            tMs: CLASS_OFFSET_MS + index * LINE_EVERY_MS,
          };
          onCaption({ ...shared, track: "original", lang: "si", text: line.si });
          const translated = line.translations[lang];
          if (translated) {
            onCaption({ ...shared, track: "translation", lang, text: translated });
          }
        },
        Math.max(0, start + index * LINE_EVERY_MS - Date.now()),
      ),
    );
    return () => timers.forEach(clearTimeout);
  },

  /** The mock cannot translate: it returns the text unchanged. */
  async translateQuestion(text) {
    return text;
  },
};
