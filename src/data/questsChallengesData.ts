import type { RegionId } from '../engine/terrain';

export type QuestKind = 'main' | 'side' | 'fluency' | 'daily';

export interface QuestDef {
  id: string;
  kind: QuestKind;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  region: RegionId;
  npcId?: string;
  xpReward: number;
  coinReward: number;
  targetCount: number;
}

/**
 * 10 Complete Quests:
 * - 6 Main story quests (Luna -> Ethan -> Mira -> Alden -> Lyra -> Alex's Sky Guardian Trial)
 * - 2 Side quests (Study Beacon Explorer & Word Mastery Collector)
 * - 1 Cross-Region Fluency Challenge
 * - 1 Repeatable Daily Vocab Practice
 */
export const QUESTS_10: readonly QuestDef[] = [
  {
    id: 'main-budi',
    kind: 'main',
    title: 'Warm Greetings',
    titleId: 'Sapaan Hangat Sehari-hari',
    description: 'Meet Luna in Harmony Village and finish her greetings quiz.',
    descriptionId: 'Temui Luna di Desa Harmoni dan selesaikan kuis sapaannya.',
    region: 'village',
    npcId: 'budi',
    xpReward: 70,
    coinReward: 35,
    targetCount: 1,
  },
  {
    id: 'main-clara',
    kind: 'main',
    title: 'Grammar Foundations',
    titleId: 'Dasar Tata Bahasa',
    description: 'Study Present Simple and word order with Ethan at Knowledge Academy.',
    descriptionId: 'Pelajari Present Simple dan susunan kalimat bersama Ethan di Akademi Pengetahuan.',
    region: 'academy',
    npcId: 'clara',
    xpReward: 85,
    coinReward: 45,
    targetCount: 1,
  },
  {
    id: 'main-dina',
    kind: 'main',
    title: 'Market Conversations',
    titleId: 'Percakapan di Pasar Kota',
    description: 'Practice shopping prices and polite requests with Mira in Modern City.',
    descriptionId: 'Berlatih harga belanja dan permintaan sopan bersama Mira di Kota Modern.',
    region: 'harbor',
    npcId: 'dina',
    xpReward: 80,
    coinReward: 45,
    targetCount: 1,
  },
  {
    id: 'main-arif',
    kind: 'main',
    title: 'Voices of the Forest',
    titleId: 'Suara Hutan Mistik',
    description: 'Learn vivid adjectives and comparatives with Alden in Mystic Forest.',
    descriptionId: 'Pelajari kata sifat dan perbandingan bersama Alden di Hutan Mistik.',
    region: 'forest',
    npcId: 'arif',
    xpReward: 85,
    coinReward: 50,
    targetCount: 1,
  },
  {
    id: 'main-sari',
    kind: 'main',
    title: 'Directions & Transit',
    titleId: 'Arah & Perjalanan Kota',
    description: 'Master city directions and travel phrases with Lyra in Modern City.',
    descriptionId: 'Kuasai petunjuk arah dan frasa perjalanan bersama Lyra di Kota Modern.',
    region: 'harbor',
    npcId: 'sari',
    xpReward: 85,
    coinReward: 50,
    targetCount: 1,
  },
  {
    id: 'main-kael',
    kind: 'main',
    title: 'Sky Guardian Mastery Trial',
    titleId: 'Ujian Penguasaan Penjaga Langit',
    description: 'Ascend to Sky Island and complete Alex’s multi-stage idiom trial.',
    descriptionId: 'Naik ke Pulau Langit dan selesaikan ujian idiom bertahap milik Alex.',
    region: 'sky',
    npcId: 'kael',
    xpReward: 120,
    coinReward: 90,
    targetCount: 1,
  },
  {
    id: 'side-beacons',
    kind: 'side',
    title: 'Beacon Seeker',
    titleId: 'Penjelajah Mercusuar Kata',
    description: 'Inspect 4 glowing 3D study beacons across the regions.',
    descriptionId: 'Periksa 4 mercusuar belajar 3D yang bercahaya di berbagai wilayah.',
    region: 'village',
    xpReward: 65,
    coinReward: 40,
    targetCount: 4,
  },
  {
    id: 'side-collector',
    kind: 'side',
    title: 'Pocket Dictionary',
    titleId: 'Kamus Saku Lengkap',
    description: 'Discover at least 20 bilingual vocabulary words or phrases.',
    descriptionId: 'Temukan minimal 20 kosakata atau frasa dwibahasa.',
    region: 'academy',
    xpReward: 75,
    coinReward: 50,
    targetCount: 20,
  },
  {
    id: 'fluency-arc',
    kind: 'fluency',
    title: 'Cross-Region Fluency Challenge',
    titleId: 'Tantangan Kefasihan Lintas Wilayah',
    description: 'Explore all 5 regions and complete 5 different regional challenges.',
    descriptionId: 'Jelajahi kelima wilayah dan selesaikan 5 tantangan regional berbeda.',
    region: 'sky',
    xpReward: 110,
    coinReward: 75,
    targetCount: 5,
  },
  {
    id: 'daily-vocab',
    kind: 'daily',
    title: 'Daily Vocab Practice',
    titleId: 'Latihan Kosakata Harian',
    description: 'Complete a Flashcard, Match Quiz, or Skill Drill session today (repeatable).',
    descriptionId: 'Selesaikan sesi Kartu Kilat, Kuis Cocok, atau Latihan Skill hari ini (dapat diulang).',
    region: 'village',
    xpReward: 35,
    coinReward: 20,
    targetCount: 1,
  },
];

export type ChallengeSkill =
  | 'match'
  | 'sentence_builder'
  | 'grammar_choice'
  | 'listening'
  | 'reading'
  | 'speaking';

export interface RegionalChallengeDef {
  id: string;
  region: RegionId;
  npcId: string;
  title: string;
  titleId: string;
  skill: ChallengeSkill;
  prompt: string;
  promptId: string;
  xpReward: number;
  coinReward: number;
}

/**
 * 9 Regional Multi-Skill Challenges spanning all 5 regions.
 */
export const REGIONAL_CHALLENGES_9: readonly RegionalChallengeDef[] = [
  { id: 'ch-village-match', region: 'village', npcId: 'budi', title: 'Plaza Greeting Match', titleId: 'Cocok Sapaan Alun-Alun', skill: 'match', prompt: 'Pair polite English greetings with their Indonesian meaning.', promptId: 'Pasangkan sapaan sopan bahasa Inggris dengan artinya.', xpReward: 30, coinReward: 15 },
  { id: 'ch-village-listen', region: 'village', npcId: 'budi', title: 'Morning Listening Check', titleId: 'Tes Menyimak Pagi', skill: 'listening', prompt: 'Hear village phrases clearly and pick the matching meaning.', promptId: 'Dengarkan frasa desa lalu pilih arti yang tepat.', xpReward: 30, coinReward: 15 },
  { id: 'ch-city-speak', region: 'harbor', npcId: 'dina', title: 'Market Price Speaking', titleId: 'Latihan Bicara Harga Pasar', skill: 'speaking', prompt: 'Practice asking prices politely aloud or by typing.', promptId: 'Berlatih menanyakan harga secara sopan lewat suara atau ketikan.', xpReward: 35, coinReward: 20 },
  { id: 'ch-city-builder', region: 'harbor', npcId: 'sari', title: 'City Directions Builder', titleId: 'Susun Kalimat Arah Kota', skill: 'sentence_builder', prompt: 'Arrange word tiles to give clear travel directions.', promptId: 'Susun kata menjadi petunjuk arah perjalanan yang jelas.', xpReward: 35, coinReward: 20 },
  { id: 'ch-forest-read', region: 'forest', npcId: 'arif', title: 'River Trail Reading', titleId: 'Membaca Jejak Sungai', skill: 'reading', prompt: 'Read short Mystic Forest postcards and answer accurately.', promptId: 'Baca kartu singkat Hutan Mistik lalu jawab dengan tepat.', xpReward: 35, coinReward: 20 },
  { id: 'ch-forest-grammar', region: 'forest', npcId: 'arif', title: 'Nature Comparatives Drill', titleId: 'Latihan Perbandingan Alam', skill: 'grammar_choice', prompt: 'Choose the right adjectives and comparative forms.', promptId: 'Pilih kata sifat dan bentuk perbandingan yang tepat.', xpReward: 35, coinReward: 20 },
  { id: 'ch-academy-grammar', region: 'academy', npcId: 'clara', title: 'Academy Tense Trial', titleId: 'Ujian Tense Akademi', skill: 'grammar_choice', prompt: 'Master Present Simple, Past Simple, and connectors.', promptId: 'Kuasai Present Simple, Past Simple, dan kata penghubung.', xpReward: 40, coinReward: 25 },
  { id: 'ch-academy-builder', region: 'academy', npcId: 'clara', title: 'Scholar Sentence Forge', titleId: 'Bengkel Kalimat Cendekia', skill: 'sentence_builder', prompt: 'Build grammatically correct English sentences from tiles.', promptId: 'Susun kalimat bahasa Inggris yang benar dari keping kata.', xpReward: 40, coinReward: 25 },
  { id: 'ch-sky-idiom-speak', region: 'sky', npcId: 'kael', title: 'Sky Guardian Fluency', titleId: 'Kefasihan Penjaga Langit', skill: 'speaking', prompt: 'Deliver confident English idioms to earn Sky Island mastery.', promptId: 'Ucapkan idiom bahasa Inggris dengan percaya diri di Pulau Langit.', xpReward: 50, coinReward: 35 },
];

// ── Standalone Replayable Skill Drill Banks ─────────────────────────────

export interface SentenceBuilderItem {
  id: string;
  region: RegionId;
  promptId: string;
  answer: string;
  tiles: string[];
  explanationId: string;
}

export const SENTENCE_BUILDER_DRILLS: readonly SentenceBuilderItem[] = [
  { id: 'sb-1', region: 'village', promptId: 'Susun: "Selamat pagi, senang bertemu denganmu."', answer: 'Good morning nice to meet you', tiles: ['you', 'Good', 'meet', 'morning', 'to', 'nice'], explanationId: 'Sapaan dimulai dengan "Good morning" diikuti "nice to meet you".' },
  { id: 'sb-2', region: 'academy', promptId: 'Susun: "Dia selalu belajar setiap malam."', answer: 'She always studies every evening', tiles: ['evening', 'studies', 'She', 'every', 'always'], explanationId: 'Adverb "always" diletakkan sebelum kata kerja utama "studies".' },
  { id: 'sb-3', region: 'harbor', promptId: 'Susun: "Permisi, berapa harga topi ini?"', answer: 'Excuse me how much is this hat', tiles: ['hat', 'how', 'Excuse', 'is', 'much', 'me', 'this'], explanationId: '"Excuse me" membuka pertanyaan harga "how much is this hat".' },
  { id: 'sb-4', region: 'harbor', promptId: 'Susun: "Berjalan lurus lalu belok kiri."', answer: 'Go straight ahead then turn left', tiles: ['turn', 'ahead', 'Go', 'left', 'straight', 'then'], explanationId: 'Gunakan urutan perintah arah: "Go straight ahead" lalu "then turn left".' },
  { id: 'sb-5', region: 'forest', promptId: 'Susun: "Kunang-kunang bercahaya menari di atas sungai."', answer: 'Glowing fireflies dance above the river', tiles: ['river', 'Glowing', 'above', 'dance', 'the', 'fireflies'], explanationId: 'Kata sifat "Glowing" menjelaskan kata benda "fireflies".' },
  { id: 'sb-6', region: 'sky', promptId: 'Susun: "Kuis itu terasa sangat mudah."', answer: 'That quiz was a piece of cake', tiles: ['cake', 'quiz', 'of', 'That', 'piece', 'was', 'a'], explanationId: 'Idiom "a piece of cake" berarti sangat mudah dilakukan.' },
];

export interface GrammarDrillItem {
  id: string;
  region: RegionId;
  promptEn: string;
  promptId: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export const GRAMMAR_CHOICE_DRILLS: readonly GrammarDrillItem[] = [
  { id: 'gr-1', region: 'academy', promptEn: 'Ethan ___ English grammar clearly every morning.', promptId: 'Pilih bentuk kata kerja Present Simple yang benar.', options: ['teach', 'teaches', 'teaching', 'taughts'], correctIndex: 1, explanationId: 'Subjek tunggal "Ethan" memakai akhiran -es pada "teach" → "teaches".' },
  { id: 'gr-2', region: 'academy', promptEn: 'Yesterday I ___ a helpful note at the library.', promptId: 'Pilih bentuk lampau (Past Simple) untuk "yesterday".', options: ['write', 'writes', 'wrote', 'writing'], correctIndex: 2, explanationId: '"Yesterday" menandakan masa lampau; lampau dari "write" adalah "wrote".' },
  { id: 'gr-3', region: 'forest', promptEn: 'The ancient pine is ___ than the small fern.', promptId: 'Pilih bentuk comparative adjective yang tepat.', options: ['tall', 'taller', 'tallest', 'more tall'], correctIndex: 1, explanationId: 'Tambahkan -er pada kata sifat pendek satu suku kata saat membandingkan dua benda.' },
  { id: 'gr-4', region: 'harbor', promptEn: 'There ___ many fresh mangoes at Mira’s stall.', promptId: 'Pilih to-be yang tepat untuk subjek jamak.', options: ['is', 'am', 'are', 'be'], correctIndex: 2, explanationId: 'Karena "mangoes" berbentuk jamak, gunakan "are".' },
  { id: 'gr-5', region: 'village', promptEn: 'I practice every day ___ I want to speak fluently.', promptId: 'Pilih kata penghubung sebab yang tepat.', options: ['because', 'under', 'quickly', 'although'], correctIndex: 0, explanationId: '"Because" menyatakan alasan ("karena").' },
  { id: 'gr-6', region: 'sky', promptEn: 'They have already ___ the Sky Island trial.', promptId: 'Pilih past participle untuk Present Perfect.', options: ['finish', 'finishing', 'finished', 'finishes'], correctIndex: 2, explanationId: 'Setelah "have already", gunakan kata kerja bentuk ke-3 ("finished").' },
];

export interface ListeningDrillItem {
  id: string;
  region: RegionId;
  spokenEn: string;
  questionId: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export const LISTENING_DRILLS: readonly ListeningDrillItem[] = [
  { id: 'ls-1', region: 'village', spokenEn: 'Good morning! Nice to meet you in Harmony Village.', questionId: 'Apa maksud kalimat yang kamu dengar?', options: ['Selamat pagi! Senang bertemu di Desa Harmoni.', 'Selamat malam, toko sudah tutup.', 'Tolong belok kanan di jembatan.', 'Saya lupa membawa kompas.'], correctIndex: 0, explanationId: 'Kalimat itu adalah sapaan pagi "Good morning" dan "Nice to meet you".' },
  { id: 'ls-2', region: 'harbor', spokenEn: 'Excuse me, how much is this fresh mango?', questionId: 'Apa yang sedang ditanyakan pembicara?', options: ['Menanyakan jadwal kereta', 'Menanyakan harga mangga segar', 'Menanyakan arah hutan', 'Menyuruh menutup pintu'], correctIndex: 1, explanationId: '"How much" dipakai untuk menanyakan harga barang.' },
  { id: 'ls-3', region: 'forest', spokenEn: 'A cool breeze moves quietly across the peaceful stone bridge.', questionId: 'Suasana apa yang digambarkan?', options: ['Badai besar di kota', 'Angin sejuk di jembatan batu yang tenang', 'Pasar yang sangat ramai', 'Kelas yang bising'], correctIndex: 1, explanationId: '"Cool breeze" = angin sejuk, "peaceful stone bridge" = jembatan batu yang tenang.' },
  { id: 'ls-4', region: 'academy', spokenEn: 'Please read each sentence carefully before you answer.', questionId: 'Apa nasihat pembicara?', options: ['Berlari secepat mungkin', 'Baca setiap kalimat dengan teliti sebelum menjawab', 'Tutup bukumu sekarang', 'Berbelok kiri di taman'], correctIndex: 1, explanationId: '"Carefully" berarti dengan teliti atau hati-hati.' },
  { id: 'ls-5', region: 'sky', spokenEn: 'Break a leg today! You have practiced hard and you are ready.', questionId: 'Mengapa pembicara mengucapkan "Break a leg"?', options: ['Untuk mengucapkan semoga berhasil', 'Untuk memperingatkan jalan licin', 'Untuk meminta makanan', 'Untuk mengajak tidur'], correctIndex: 0, explanationId: 'Idiom "Break a leg" berarti mendoakan keberuntungan dan semangat.' },
];

export interface ReadingDrillItem {
  id: string;
  region: RegionId;
  title: string;
  passageEn: string;
  passageId: string;
  questionEn: string;
  questionId: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export const READING_DRILLS: readonly ReadingDrillItem[] = [
  { id: 'rd-1', region: 'village', title: 'Morning at the Plaza', passageEn: 'Every morning Luna sweeps the cobblestone square beside the fountain. She greets neighbors with a warm smile and helps new travelers find their way.', passageId: 'Setiap pagi Luna menyapu alun-alun batu di samping air mancur. Ia menyapa tetangga dengan senyum hangat dan membantu petualang baru menemukan jalan.', questionEn: 'Where does Luna greet her neighbors?', questionId: 'Di mana Luna menyapa para tetangganya?', options: ['Beside the fountain in Harmony Village', 'Inside a submarine', 'On top of a snowy volcano', 'At an airport runway'], correctIndex: 0, explanationId: 'Bacaan menyebut "the cobblestone square beside the fountain".' },
  { id: 'rd-2', region: 'harbor', title: 'At Mira’s Stall', passageEn: 'Mira sells fresh oranges and warm bread on the boardwalk. Students receive a ten percent discount if they ask politely and keep their receipt.', passageId: 'Mira menjual jeruk segar dan roti hangat di dermaga kayu. Pelajar mendapat diskon sepuluh persen jika bertanya sopan dan menyimpan struk.', questionEn: 'How can students earn a discount?', questionId: 'Bagaimana pelajar bisa mendapat diskon?', options: ['By shouting loudly', 'By asking politely and keeping the receipt', 'By arriving at midnight', 'By running past the stall'], correctIndex: 1, explanationId: 'Bacaan menjelaskan: "ask politely and keep their receipt".' },
  { id: 'rd-3', region: 'forest', title: 'Firefly Evening', passageEn: 'When dusk arrives, glowing fireflies rise above the calm stream in Mystic Forest. Alden carries a bright lantern to protect the peaceful trail.', passageId: 'Saat senja tiba, kunang-kunang bercahaya naik di atas sungai tenang di Hutan Mistik. Alden membawa lentera terang untuk menjaga jalur damai itu.', questionEn: 'What does Alden carry at dusk?', questionId: 'Apa yang dibawa Alden saat senja?', options: ['A bright lantern', 'A heavy television', 'A broken bicycle', 'A paper umbrella'], correctIndex: 0, explanationId: 'Bacaan menyebut "Alden carries a bright lantern".' },
  { id: 'rd-4', region: 'academy', title: 'The Quiet Library', passageEn: 'Curious students visit Knowledge Academy every afternoon to improve their grammar. Because they practice carefully, they feel more confident when speaking.', passageId: 'Pelajar yang ingin tahu mengunjungi Akademi Pengetahuan setiap sore untuk meningkatkan tata bahasa mereka. Karena berlatih teliti, mereka lebih percaya diri saat berbicara.', questionEn: 'Why do the students feel more confident?', questionId: 'Mengapa para pelajar merasa lebih percaya diri?', options: ['Because they skip every lesson', 'Because they practice carefully', 'Because they sleep all day', 'Because they hide their books'], correctIndex: 1, explanationId: 'Teks menyebut "Because they practice carefully".' },
  { id: 'rd-5', region: 'sky', title: 'Above the Clouds', passageEn: 'After crossing all five regions, Maya climbed the Rainbow Stairway. When she passed Alex’s fluency trial, she felt on cloud nine!', passageId: 'Setelah menjelajahi kelima wilayah, Maya menaiki Tangga Pelangi. Saat ia lulus ujian kefasihan Alex, ia merasa sangat bahagia!', questionEn: 'How did Maya feel after passing Alex’s trial?', questionId: 'Bagaimana perasaan Maya setelah lulus ujian Alex?', options: ['Extremely happy (on cloud nine)', 'Angry and tired', 'Lost in the fog', 'Under the weather'], correctIndex: 0, explanationId: 'Idiom "on cloud nine" berarti sangat bahagia.' },
];

export interface SpeakingDrillItem {
  id: string;
  region: RegionId;
  targetPhrase: string;
  meaningId: string;
  phonetic: string;
  hintId: string;
}

export const SPEAKING_DRILLS: readonly SpeakingDrillItem[] = [
  { id: 'sp-1', region: 'village', targetPhrase: 'Good morning, nice to meet you', meaningId: 'Selamat pagi, senang bertemu denganmu', phonetic: '/ɡʊd ˈmɔːr.nɪŋ naɪs tuː miːt juː/', hintId: 'Ucapkan atau ketik frasa sapaan lengkap.' },
  { id: 'sp-2', region: 'harbor', targetPhrase: 'How much is this fresh mango', meaningId: 'Berapa harga mangga segar ini', phonetic: '/haʊ mʌtʃ ɪz ðɪs freʃ ˈmæŋ.ɡəʊ/', hintId: 'Latih kalimat tanya harga yang sopan.' },
  { id: 'sp-3', region: 'harbor', targetPhrase: 'Go straight ahead and turn left', meaningId: 'Lurus ke depan lalu belok kiri', phonetic: '/ɡəʊ streɪt əˈhed ænd tɜːrn left/', hintId: 'Berikan petunjuk arah dengan jelas.' },
  { id: 'sp-4', region: 'forest', targetPhrase: 'The forest feels peaceful today', meaningId: 'Hutan terasa damai hari ini', phonetic: '/ðə ˈfɒr.ɪst fiːlz ˈpiːs.fəl təˈdeɪ/', hintId: 'Tekankan kata sifat "peaceful".' },
  { id: 'sp-5', region: 'sky', targetPhrase: 'That quiz was a piece of cake', meaningId: 'Kuis itu terasa sangat mudah', phonetic: '/ðæt kwɪz wɒz ə piːs əv keɪk/', hintId: 'Ucapkan idiom "piece of cake" dengan percaya diri.' },
];

/**
 * Pure normalized similarity scorer for Speaking & typed fallback drills.
 */
export function scoreSpokenMatch(input: string, target: string): { matched: boolean; score: number } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const a = norm(input);
  const b = norm(target);
  if (!a || !b) return { matched: false, score: 0 };
  if (a === b) return { matched: true, score: 1 };
  const targetWords = b.split(' ');
  const inputSet = new Set(a.split(' '));
  let hits = 0;
  for (const w of targetWords) {
    if (inputSet.has(w)) hits++;
  }
  const score = hits / targetWords.length;
  return { matched: score >= 0.72, score };
}
