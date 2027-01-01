import { speechEngine, type SpeechGender } from '../audio/speechEngine';
import type { RegionId } from '../engine/terrain';
import { VOCABULARY_60, getVocabForNpc, type VocabItem } from './vocabData';

export type { VocabItem };

export interface QuizQuestion {
  id: string;
  type: 'choice';
  promptEn: string;
  promptId: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export interface DialogueLine {
  en: string;
  id: string;
}

export interface DialogueContext {
  completedNpcs: string[];
  learnedVocabCount: number;
  completedChallengesCount: number;
  visitedRegionsCount: number;
  discoveredBeaconsCount: number;
}

export interface BranchingDialogueResult {
  stageLabel: string;
  stageLabelId: string;
  greetingEn: string;
  greetingId: string;
  lines: DialogueLine[];
  tipEn: string;
  tipId: string;
  recommendedChallengeId?: string;
}

export interface NpcCurriculum {
  id: string;
  name: string;
  title: string;
  titleId: string;
  region: RegionId;
  accentHex: string;
  questTitle: string;
  questTitleId: string;
  greetingEn: string;
  greetingId: string;
  introLines: DialogueLine[];
  vocab: VocabItem[];
  quiz: QuizQuestion[];
  xpReward: number;
  coinReward: number;
}

export const NPC_CURRICULUM: readonly NpcCurriculum[] = [
  {
    id: 'budi',
    name: 'Luna',
    title: 'Village Guide',
    titleId: 'Pemandu Desa',
    region: 'village',
    accentHex: '#2563a8',
    questTitle: 'Warm Greetings',
    questTitleId: 'Sapaan Hangat Sehari-hari',
    greetingEn: 'Welcome to Harmony Village Plaza! Ready to practice English greetings?',
    greetingId: 'Selamat datang di Alun-Alun Desa Harmoni! Siap berlatih sapaan bahasa Inggris?',
    introLines: [
      {
        en: 'Good morning, traveler! In English, polite greetings open every friendly conversation.',
        id: 'Selamat pagi, petualang! Dalam bahasa Inggris, sapaan sopan membuka setiap percakapan ramah.',
      },
      {
        en: 'Use "Nice to meet you" when meeting someone for the first time.',
        id: 'Gunakan "Nice to meet you" saat pertama kali bertemu seseorang.',
      },
      {
        en: 'Tap glowing study beacons around each region to collect extra vocabulary words!',
        id: 'Ketuk mercusuar belajar bercahaya di setiap wilayah untuk mengumpulkan kosakata tambahan!',
      },
    ],
    vocab: getVocabForNpc('budi').slice(0, 4),
    quiz: [
      {
        id: 'qb-1',
        type: 'choice',
        promptEn: 'Someone says: "Thank you for your help!" How do you reply politely?',
        promptId: 'Seseorang berkata: "Thank you for your help!" Bagaimana balasan yang sopan?',
        options: ['You are welcome', 'Good night', 'Excuse me', 'See you yesterday'],
        correctIndex: 0,
        explanationId: '"You are welcome" berarti "Sama-sama", balasan sopan untuk ucapan terima kasih.',
      },
      {
        id: 'qb-2',
        type: 'choice',
        promptEn: 'Which greeting fits when you meet a new friend at 8:00 AM?',
        promptId: 'Sapaan mana yang tepat saat bertemu teman baru pukul 08.00 pagi?',
        options: ['Good evening', 'Good morning', 'Goodbye', 'Good night'],
        correctIndex: 1,
        explanationId: '"Good morning" digunakan pada pagi hari hingga siang menjelang pukul 12.00.',
      },
      {
        id: 'qb-3',
        type: 'choice',
        promptEn: 'Complete the sentence: "Hello, my name ___ Rina."',
        promptId: 'Lengkapi kalimat: "Hello, my name ___ Rina."',
        options: ['are', 'am', 'is', 'be'],
        correctIndex: 2,
        explanationId: 'Subjek tunggal "my name" menggunakan to-be "is".',
      },
    ],
    xpReward: 70,
    coinReward: 35,
  },
  {
    id: 'clara',
    name: 'Ethan',
    title: 'Academy Headmaster',
    titleId: 'Kepala Akademi',
    region: 'academy',
    accentHex: '#6d4aff',
    questTitle: 'Grammar Foundations',
    questTitleId: 'Dasar Tata Bahasa',
    greetingEn: 'Step into Knowledge Academy. Strong sentences begin with clear tenses!',
    greetingId: 'Masuklah ke Akademi Pengetahuan. Kalimat yang kuat dimulai dari tense yang tepat!',
    introLines: [
      {
        en: 'We use Present Simple for daily habits, like "She always studies every evening."',
        id: 'Kita memakai Present Simple untuk kebiasaan harian, misalnya "She always studies every evening."',
      },
      {
        en: 'Remember to add -s or -es to verbs for singular subjects: he, she, and it.',
        id: 'Ingat untuk menambahkan -s atau -es pada kata kerja untuk subjek tunggal: he, she, dan it.',
      },
      {
        en: 'Use "because" to connect your idea with a clear reason.',
        id: 'Gunakan "because" untuk menghubungkan idemu dengan alasan yang jelas.',
      },
    ],
    vocab: getVocabForNpc('clara').slice(0, 4),
    quiz: [
      {
        id: 'qc-1',
        type: 'choice',
        promptEn: 'Choose the correct Present Simple sentence:',
        promptId: 'Pilih kalimat Present Simple yang benar:',
        options: ['He go to school every day.', 'He goes to school every day.', 'He going to school every day.', 'He gone to school every day.'],
        correctIndex: 1,
        explanationId: 'Untuk subjek "He", kata kerja "go" mendapat akhiran -es menjadi "goes".',
      },
      {
        id: 'qc-2',
        type: 'choice',
        promptEn: 'Yesterday I ___ a wonderful book at the Academy.',
        promptId: 'Yesterday I ___ a wonderful book at the Academy.',
        options: ['read', 'reading', 'reads', 'will read'],
        correctIndex: 0,
        explanationId: 'Kata "yesterday" menandakan masa lampau. Bentuk lampau dari "read" tetap ditulis "read" (dibaca /red/).',
      },
      {
        id: 'qc-3',
        type: 'choice',
        promptEn: 'Which word means "karena" in English?',
        promptId: 'Kata mana yang berarti "karena" dalam bahasa Inggris?',
        options: ['Although', 'Because', 'Before', 'Between'],
        correctIndex: 1,
        explanationId: '"Because" menyatakan sebab atau alasan ("karena").',
      },
    ],
    xpReward: 85,
    coinReward: 45,
  },
  {
    id: 'dina',
    name: 'Mira',
    title: 'Market Merchant',
    titleId: 'Pedagang Pasar',
    region: 'harbor',
    accentHex: '#c74d3d',
    questTitle: 'Market Conversations',
    questTitleId: 'Percakapan di Pasar Kota',
    greetingEn: 'Fresh mangoes and warm bread! Welcome to Modern City Market.',
    greetingId: 'Mangga segar dan roti hangat! Selamat datang di Pasar Kota Modern.',
    introLines: [
      {
        en: 'Ask "How much is this?" whenever you want to know the price of an item.',
        id: 'Tanyakan "How much is this?" setiap kali ingin mengetahui harga sebuah barang.',
      },
      {
        en: 'Say "Could I have two, please?" to sound polite when ordering.',
        id: 'Ucapkan "Could I have two, please?" agar terdengar sopan saat memesan.',
      },
      {
        en: 'Always ask politely if there is a student discount, and keep your receipt!',
        id: 'Tanyakan dengan sopan apakah ada diskon pelajar, dan simpan struk belanjamu!',
      },
    ],
    vocab: getVocabForNpc('dina').slice(0, 4),
    quiz: [
      {
        id: 'qd-1',
        type: 'choice',
        promptEn: 'You want to know the price of a scarf. What do you ask?',
        promptId: 'Kamu ingin mengetahui harga syal. Apa yang kamu tanyakan?',
        options: ['How old is this scarf?', 'How much is this scarf?', 'How tall is this scarf?', 'Where is morning?'],
        correctIndex: 1,
        explanationId: '"How much" digunakan untuk menanyakan harga barang.',
      },
      {
        id: 'qd-2',
        type: 'choice',
        promptEn: 'What does "fresh" mean in Bahasa Indonesia?',
        promptId: 'Apa arti kata "fresh" dalam Bahasa Indonesia?',
        options: ['Mahal', 'Lama', 'Segar', 'Pahit'],
        correctIndex: 2,
        explanationId: '"Fresh" berarti segar, sering dipakai untuk buah, sayuran, dan udara.',
      },
      {
        id: 'qd-3',
        type: 'choice',
        promptEn: 'Which phrase is the most polite when buying bread?',
        promptId: 'Ungkapan mana yang paling sopan saat membeli roti?',
        options: ['Give me bread!', 'Could I have two loaves, please?', 'Bread now.', 'You give bread.'],
        correctIndex: 1,
        explanationId: 'Menggunakan "Could I have..., please?" sangat sopan dalam bahasa Inggris.',
      },
    ],
    xpReward: 80,
    coinReward: 45,
  },
  {
    id: 'arif',
    name: 'Alden',
    title: 'Forest Ranger',
    titleId: 'Penjaga Hutan',
    region: 'forest',
    accentHex: '#2d7a4f',
    questTitle: 'Voices of the Forest',
    questTitleId: 'Suara Hutan Mistik',
    greetingEn: 'Listen to the river! Mystic Forest is full of vivid adjectives.',
    greetingId: 'Dengarkan suara sungai! Hutan Mistik penuh dengan kata sifat yang indah.',
    introLines: [
      {
        en: 'Adjectives describe nouns: "a peaceful stream", "glowing fireflies", "ancient oaks".',
        id: 'Kata sifat menjelaskan kata benda: "sungai tenang", "kunang-kunang bercahaya", "ek kuno".',
      },
      {
        en: 'Compare two things using "-er" or "more", like "taller" and "more peaceful".',
        id: 'Bandingkan dua hal dengan "-er" atau "more", seperti "taller" dan "more peaceful".',
      },
      {
        en: 'At dusk, follow the lanterns across the stone bridge to discover forest beacons.',
        id: 'Saat senja, ikuti lentera melewati jembatan batu untuk menemukan mercusuar hutan.',
      },
    ],
    vocab: getVocabForNpc('arif').slice(0, 4),
    quiz: [
      {
        id: 'qa-1',
        type: 'choice',
        promptEn: 'Which adjective best describes a calm, quiet forest?',
        promptId: 'Kata sifat mana yang paling menggambarkan hutan yang tenang dan damai?',
        options: ['Noisy', 'Peaceful', 'Broken', 'Hungry'],
        correctIndex: 1,
        explanationId: '"Peaceful" berarti damai dan tenang.',
      },
      {
        id: 'qa-2',
        type: 'choice',
        promptEn: 'Choose the correct comparative: "That pine tree is ___ than the bush."',
        promptId: 'Pilih perbandingan yang benar: "That pine tree is ___ than the bush."',
        options: ['tall', 'taller', 'tallest', 'more tall'],
        correctIndex: 1,
        explanationId: 'Untuk kata sifat pendek "tall", tambahkan -er menjadi "taller" saat membandingkan dua hal.',
      },
      {
        id: 'qa-3',
        type: 'choice',
        promptEn: 'What does "breeze" mean?',
        promptId: 'Apa arti kata "breeze"?',
        options: ['Badai salju', 'Angin sepoi-sepoi', 'Gelombang tinggi', 'Petir'],
        correctIndex: 1,
        explanationId: '"Breeze" berarti angin lembut atau sepoi-sepoi.',
      },
    ],
    xpReward: 85,
    coinReward: 50,
  },
  {
    id: 'sari',
    name: 'Lyra',
    title: 'City Navigator',
    titleId: 'Navigator Kota',
    region: 'harbor',
    accentHex: '#0e7490',
    questTitle: 'Directions & Transit',
    questTitleId: 'Arah & Perjalanan Kota',
    greetingEn: 'Every journey needs a clear direction. Let us master travel English!',
    greetingId: 'Setiap perjalanan butuh arah yang jelas. Ayo kuasai bahasa Inggris perjalanan!',
    introLines: [
      {
        en: 'Use "Go straight ahead", "Turn left", and "Turn right" to guide fellow travelers.',
        id: 'Gunakan "Go straight ahead", "Turn left", dan "Turn right" untuk memandu sesama petualang.',
      },
      {
        en: 'Open politely with "Excuse me, could you tell me the way to...?"',
        id: 'Awali pertanyaan dengan sopan: "Excuse me, could you tell me the way to...?"',
      },
      {
        en: 'Check the ferry schedule and use the crosswalk on busy Modern City roads.',
        id: 'Cek jadwal feri dan gunakan penyeberangan jalan di jalanan ramai Kota Modern.',
      },
    ],
    vocab: getVocabForNpc('sari').slice(0, 4),
    quiz: [
      {
        id: 'qs-1',
        type: 'choice',
        promptEn: 'How do you say "Lurus ke depan" in English?',
        promptId: 'Bagaimana mengatakan "Lurus ke depan" dalam bahasa Inggris?',
        options: ['Turn back', 'Straight ahead', 'Next door', 'Under water'],
        correctIndex: 1,
        explanationId: '"Straight ahead" berarti lurus ke depan.',
      },
      {
        id: 'qs-2',
        type: 'choice',
        promptEn: 'Polite way to start asking a stranger for directions:',
        promptId: 'Cara sopan membuka pertanyaan arah pada orang asing:',
        options: ['Hey you, where?', 'Excuse me, could you tell me the way to...?', 'Stop and talk.', 'Where go?'],
        correctIndex: 1,
        explanationId: '"Excuse me, could you tell me..." adalah ungkapan pembuka yang sopan.',
      },
      {
        id: 'qs-3',
        type: 'choice',
        promptEn: 'Which word means "perjalanan"?',
        promptId: 'Kata mana yang berarti "perjalanan"?',
        options: ['Journey', 'Kitchen', 'Feather', 'Pocket'],
        correctIndex: 0,
        explanationId: '"Journey" berarti perjalanan dari satu tempat ke tempat lain.',
      },
    ],
    xpReward: 85,
    coinReward: 50,
  },
  {
    id: 'kael',
    name: 'Alex',
    title: 'Sky Guardian',
    titleId: 'Penjaga Pulau Langit',
    region: 'sky',
    accentHex: '#0284c7',
    questTitle: 'Sky Guardian Mastery Trial',
    questTitleId: 'Ujian Penguasaan Penjaga Langit',
    greetingEn: 'You climbed above the clouds! Now master expressive English idioms.',
    greetingId: 'Kamu telah naik ke atas awan! Kini kuasai idiom bahasa Inggris yang ekspresif.',
    introLines: [
      {
        en: '"A piece of cake" means something is very easy to do.',
        id: '"A piece of cake" artinya sesuatu yang sangat mudah dilakukan.',
      },
      {
        en: '"Break a leg" is a cheerful way to wish someone good luck!',
        id: '"Break a leg" adalah cara ceria mengucapkan semoga sukses!',
      },
      {
        en: 'Pass my trial to earn the Sky Master rank of English World.',
        id: 'Lulus ujianku untuk meraih peringkat Sky Master di English World.',
      },
    ],
    vocab: getVocabForNpc('kael').slice(0, 4),
    quiz: [
      {
        id: 'qk-1',
        type: 'choice',
        promptEn: 'What does "This lesson is a piece of cake" mean?',
        promptId: 'Apa arti ungkapan "This lesson is a piece of cake"?',
        options: ['The lesson is delicious', 'The lesson is very easy', 'The lesson is expensive', 'The lesson is canceled'],
        correctIndex: 1,
        explanationId: '"A piece of cake" adalah idiom yang berarti sesuatu yang sangat mudah.',
      },
      {
        id: 'qk-2',
        type: 'choice',
        promptEn: 'Your friend is about to give a speech. You say "Break a leg!" This means:',
        promptId: 'Temanmu akan berpidato. Kamu berkata "Break a leg!" Artinya:',
        options: ['Be careful of stairs', 'Good luck!', 'Stop talking', 'Go home'],
        correctIndex: 1,
        explanationId: '"Break a leg!" digunakan untuk menyemangati dan mendoakan keberuntungan.',
      },
      {
        id: 'qk-3',
        type: 'choice',
        promptEn: 'If someone feels "under the weather", how do they feel?',
        promptId: 'Jika seseorang merasa "under the weather", bagaimana keadaannya?',
        options: ['Slightly sick or unwell', 'Very rich', 'Super fast', 'Excited to fly'],
        correctIndex: 0,
        explanationId: '"Under the weather" adalah idiom untuk merasa kurang sehat atau tidak enak badan.',
      },
    ],
    xpReward: 120,
    coinReward: 90,
  },
];

export const ALL_VOCAB: readonly VocabItem[] = VOCABULARY_60;

export function getNpcCurriculum(id: string): NpcCurriculum | undefined {
  return NPC_CURRICULUM.find((n) => n.id === id);
}

/**
 * Generates context-aware branching dialogue adapting to completed quests,
 * discovered words, regional challenges, and Alex's multi-stage Sky Guardian mastery arc.
 */
export function getBranchingDialogue(
  npc: NpcCurriculum,
  ctx: DialogueContext,
): BranchingDialogueResult {
  const npcDone = ctx.completedNpcs.includes(npc.id);
  const mainlandDone = ['budi', 'clara', 'dina', 'arif', 'sari'].filter((id) =>
    ctx.completedNpcs.includes(id),
  ).length;

  // Special multi-stage Sky Guardian Mastery Arc for Alex
  if (npc.id === 'kael') {
    if (npcDone && ctx.completedChallengesCount >= 5) {
      return {
        stageLabel: 'Arc Stage 4 · Sky Master Honored',
        stageLabelId: 'Tahap 4 · Kehormatan Sky Master',
        greetingEn: 'Magnificent, Sky Master! Your fluency shines brighter than the temple runes.',
        greetingId: 'Luar biasa, Sky Master! Kefasihanmu bersinar lebih terang dari rune kuil ini.',
        lines: [
          {
            en: 'You conquered all five regions and mastered idioms, grammar, listening, and speaking.',
            id: 'Kamu telah menaklukkan kelima wilayah serta menguasai idiom, tata bahasa, menyimak, dan bicara.',
          },
          {
            en: 'Keep practicing Daily Vocab Practice whenever you visit so your fluency stays sharp!',
            id: 'Tetap jalani Latihan Kosakata Harian setiap berkunjung agar kefasihanmu selalu tajam!',
          },
        ],
        tipEn: 'Try replaying Sky Guardian Fluency in the Learning Hub to keep a daily streak.',
        tipId: 'Coba ulangi Kefasihan Penjaga Langit di Pusat Belajar untuk menjaga streak harianmu.',
        recommendedChallengeId: 'ch-sky-idiom-speak',
      };
    }
    if (npcDone) {
      return {
        stageLabel: 'Arc Stage 3 · Guardian Certified',
        stageLabelId: 'Tahap 3 · Penjaga Tersertifikasi',
        greetingEn: 'You passed my idiom trial! Complete 5 regional challenges to unlock true mastery.',
        greetingId: 'Kamu telah lulus ujian idiomku! Selesaikan 5 tantangan regional untuk penguasaan penuh.',
        lines: [
          {
            en: `Progress check: ${mainlandDone}/5 mainland mentors cleared and ${ctx.completedChallengesCount}/9 challenges finished.`,
            id: `Progres saat ini: ${mainlandDone}/5 mentor daratan selesai dan ${ctx.completedChallengesCount}/9 tantangan tuntas.`,
          },
          {
            en: '"Once in a blue moon" means very rarely—but your hard work shines every single day!',
            id: '"Once in a blue moon" berarti sangat jarang—tetapi kerja kerasmu bersinar setiap hari!',
          },
        ],
        tipEn: 'Finish the Cross-Region Fluency Challenge inside the Learning Hub.',
        tipId: 'Selesaikan Tantangan Kefasihan Lintas Wilayah di dalam Pusat Belajar.',
        recommendedChallengeId: 'ch-sky-idiom-speak',
      };
    }
    if (mainlandDone >= 3) {
      return {
        stageLabel: 'Arc Stage 2 · Trial Challenger',
        stageLabelId: 'Tahap 2 · Penantang Ujian Langit',
        greetingEn: `Impressive climb! With ${mainlandDone}/5 mentors cleared, you are ready for the Sky Guardian Trial.`,
        greetingId: `Pendakian hebat! Dengan ${mainlandDone}/5 mentor selesai, kamu siap menghadapi Ujian Penjaga Langit.`,
        lines: npc.introLines,
        tipEn: 'Remember: idioms express ideas figuratively, not word-for-word.',
        tipId: 'Ingat: idiom mengungkapkan makna kiasan, bukan arti harfiah kata per kata.',
        recommendedChallengeId: 'ch-sky-idiom-speak',
      };
    }
    return {
      stageLabel: 'Arc Stage 1 · Early Climber',
      stageLabelId: 'Tahap 1 · Pendaki Pemula',
      greetingEn: 'Whoa, you reached Sky Island early! Courage brings you high above the clouds.',
      greetingId: 'Wah, kamu mencapai Pulau Langit lebih awal! Keberanian membawamu tinggi di atas awan.',
      lines: [
        {
          en: `So far you have learned ${ctx.learnedVocabCount}/60 words and cleared ${mainlandDone}/5 mainland mentors.`,
          id: `Sejauh ini kamu sudah mempelajari ${ctx.learnedVocabCount}/60 kata dan menyelesaikan ${mainlandDone}/5 mentor daratan.`,
        },
        ...npc.introLines.slice(0, 2),
      ],
      tipEn: 'You can attempt my trial now, or explore Harmony Village and Knowledge Academy first!',
      tipId: 'Kamu bisa mencoba ujianku sekarang, atau jelajahi Desa Harmoni dan Akademi Pengetahuan dulu!',
      recommendedChallengeId: 'ch-sky-idiom-speak',
    };
  }

  // Standard adaptive branching for Luna, Ethan, Mira, Alden, Lyra
  const challengeMap: Record<string, string> = {
    budi: 'ch-village-match',
    clara: 'ch-academy-grammar',
    dina: 'ch-city-speak',
    arif: 'ch-forest-read',
    sari: 'ch-city-builder',
  };

  if (npcDone) {
    return {
      stageLabel: 'Mentor Review · Completed',
      stageLabelId: 'Ulasan Mentor · Selesai',
      greetingEn: `Great to see you again! You have already completed "${npc.questTitle}".`,
      greetingId: `Senang bertemu lagi! Kamu sudah menyelesaikan "${npc.questTitleId}".`,
      lines: [
        {
          en: `You have discovered ${ctx.learnedVocabCount}/60 words and ${ctx.discoveredBeaconsCount}/10 study beacons so far.`,
          id: `Kamu sudah menemukan ${ctx.learnedVocabCount}/60 kata dan ${ctx.discoveredBeaconsCount}/10 mercusuar belajar sejauh ini.`,
        },
        {
          en: 'Retake my quiz anytime to earn 3 stars, or try the regional skill challenge!',
          id: 'Ulangi kuisku kapan saja untuk meraih 3 bintang, atau coba tantangan skill wilayah ini!',
        },
      ],
      tipEn: 'Keep practicing aloud or with flashcards in the Learning Hub.',
      tipId: 'Terus berlatih bersuara atau dengan kartu kilat di Pusat Belajar.',
      recommendedChallengeId: challengeMap[npc.id],
    };
  }

  if (npc.id === 'budi' && ctx.discoveredBeaconsCount > 0) {
    return {
      stageLabel: 'First Chapter · Curious Explorer',
      stageLabelId: 'Bab Pertama · Penjelajah Cerdas',
      greetingEn: 'I saw you inspecting a glowing study beacon! You learn quickly.',
      greetingId: 'Aku melihatmu memeriksa mercusuar belajar bercahaya! Kamu cepat belajar.',
      lines: npc.introLines,
      tipEn: 'Finish my warm greetings quiz, then visit Ethan in Knowledge Academy to the west.',
      tipId: 'Selesaikan kuis sapaanku, lalu kunjungi Ethan di Akademi Pengetahuan sebelah barat.',
      recommendedChallengeId: challengeMap.budi,
    };
  }

  return {
    stageLabel: 'Active Story Quest',
    stageLabelId: 'Misi Cerita Aktif',
    greetingEn: npc.greetingEn,
    greetingId: npc.greetingId,
    lines: npc.introLines,
    tipEn: 'Tap "Hear" or "Slow 0.72×" on any phrase to build crisp pronunciation.',
    tipId: 'Ketuk "Dengar" atau "Pelan 0.72×" pada frasa mana pun untuk melatih pelafalan.',
    recommendedChallengeId: challengeMap[npc.id],
  };
}

/**
 * Pronounces an English word/sentence via the upgraded speechEngine
 * with async voice caching, male-NPC filtering, and slow-speed playback.
 */
export function speakEnglish(
  text: string,
  opts?: { slow?: boolean; npcId?: string; gender?: SpeechGender },
): boolean {
  return speechEngine.speak({
    text,
    lang: 'en-US',
    slow: opts?.slow,
    npcId: opts?.npcId,
    gender: opts?.gender,
  }).ok;
}

export function speakIndonesian(text: string): boolean {
  return speechEngine.speak({
    text,
    lang: 'id-ID',
    gender: 'neutral',
  }).ok;
}

export function replayLastSpeech(): boolean {
  return speechEngine.replayLast().ok;
}
