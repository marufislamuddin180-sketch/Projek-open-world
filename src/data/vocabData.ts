import type { RegionId } from '../engine/terrain';

export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'phrase' | 'adverb' | 'idiom';

export interface VocabItem {
  id: string;
  en: string;
  idn: string;
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  region: RegionId;
  example: string;
  exampleId: string;
  propTag: string;
  npcId: string;
  starter?: boolean;
}

/**
 * Complete 60-word bilingual English–Indonesian dictionary (12 entries per region).
 * Linked to the 6 NPC mentors and 10 glowing 3D study beacons.
 */
export const VOCABULARY_60: readonly VocabItem[] = [
  // ── HARMONY VILLAGE (village) — 12 entries ──────────────────────────────
  { id: 'v-01', en: 'Good morning', idn: 'Selamat pagi', phonetic: '/ɡʊd ˈmɔːr.nɪŋ/', partOfSpeech: 'phrase', region: 'village', example: 'Good morning, how are you today?', exampleId: 'Selamat pagi, apa kabarmu hari ini?', propTag: 'Village Plaza', npcId: 'budi', starter: true },
  { id: 'v-02', en: 'Nice to meet you', idn: 'Senang bertemu denganmu', phonetic: '/naɪs tuː miːt juː/', partOfSpeech: 'phrase', region: 'village', example: 'I am Luna. Nice to meet you!', exampleId: 'Saya Luna. Senang bertemu denganmu!', propTag: 'Village Plaza', npcId: 'budi', starter: true },
  { id: 'v-03', en: 'You are welcome', idn: 'Sama-sama', phonetic: '/juː ɑːr ˈwel.kəm/', partOfSpeech: 'phrase', region: 'village', example: 'Thank you for the map! — You are welcome.', exampleId: 'Terima kasih atas petanya! — Sama-sama.', propTag: 'Village Plaza', npcId: 'budi', starter: true },
  { id: 'v-04', en: 'See you later', idn: 'Sampai jumpa nanti', phonetic: '/siː juː ˈleɪ.tər/', partOfSpeech: 'phrase', region: 'village', example: 'I must go now. See you later!', exampleId: 'Saya harus pergi sekarang. Sampai jumpa nanti!', propTag: 'Village Plaza', npcId: 'budi', starter: true },
  { id: 'v-05', en: 'Neighbor', idn: 'Tetangga', phonetic: '/ˈneɪ.bər/', partOfSpeech: 'noun', region: 'village', example: 'Our neighbor brings warm bread every Sunday.', exampleId: 'Tetangga kami membawakan roti hangat setiap Minggu.', propTag: 'Fountain Greetings Stone', npcId: 'budi' },
  { id: 'v-06', en: 'Friendly', idn: 'Ramah', phonetic: '/ˈfrend.li/', partOfSpeech: 'adjective', region: 'village', example: 'Everyone in Harmony Village is very friendly.', exampleId: 'Semua orang di Desa Harmoni sangat ramah.', propTag: 'Fountain Greetings Stone', npcId: 'budi' },
  { id: 'v-07', en: 'Excuse me', idn: 'Permisi', phonetic: '/ɪkˈskjuːz miː/', partOfSpeech: 'phrase', region: 'village', example: 'Excuse me, may I sit on this bench?', exampleId: 'Permisi, boleh saya duduk di bangku ini?', propTag: 'Fountain Greetings Stone', npcId: 'budi' },
  { id: 'v-08', en: 'Fountain', idn: 'Air mancur', phonetic: '/ˈfaʊn.tən/', partOfSpeech: 'noun', region: 'village', example: 'Let us meet beside the sparkling fountain.', exampleId: 'Mari bertemu di samping air mancur yang berkilau.', propTag: 'Fountain Greetings Stone', npcId: 'budi' },
  { id: 'v-09', en: 'Welcome', idn: 'Selamat datang', phonetic: '/ˈwel.kəm/', partOfSpeech: 'phrase', region: 'village', example: 'Welcome to our cozy cottage courtyard!', exampleId: 'Selamat datang di halaman pondok kami yang nyaman!', propTag: 'Cottage Courtyard Scroll', npcId: 'budi' },
  { id: 'v-10', en: 'Help', idn: 'Membantu / pertolongan', phonetic: '/help/', partOfSpeech: 'verb', region: 'village', example: 'Thank you for helping me carry the books.', exampleId: 'Terima kasih sudah membantuku membawa buku-buku.', propTag: 'Cottage Courtyard Scroll', npcId: 'budi' },
  { id: 'v-11', en: 'Cottage', idn: 'Pondok', phonetic: '/ˈkɒt.ɪdʒ/', partOfSpeech: 'noun', region: 'village', example: 'A red roof covers the peaceful cottage.', exampleId: 'Atap merah menutupi pondok yang tenang itu.', propTag: 'Cottage Courtyard Scroll', npcId: 'budi' },
  { id: 'v-12', en: 'Windmill', idn: 'Kincir angin', phonetic: '/ˈwɪnd.mɪl/', partOfSpeech: 'noun', region: 'village', example: 'The hillside windmill turns slowly in the breeze.', exampleId: 'Kincir angin di bukit berputar pelan tertiup angin.', propTag: 'Cottage Courtyard Scroll', npcId: 'budi' },

  // ── MODERN CITY (harbor) — 12 entries ───────────────────────────────────
  { id: 'h-01', en: 'How much', idn: 'Berapa harganya', phonetic: '/haʊ mʌtʃ/', partOfSpeech: 'phrase', region: 'harbor', example: 'How much is one basket of apples?', exampleId: 'Berapa harga satu keranjang apel?', propTag: 'Market Stall', npcId: 'dina' },
  { id: 'h-02', en: 'Discount', idn: 'Potongan harga / diskon', phonetic: '/ˈdɪs.kaʊnt/', partOfSpeech: 'noun', region: 'harbor', example: 'There is a small discount for students.', exampleId: 'Ada potongan harga kecil untuk pelajar.', propTag: 'Market Stall', npcId: 'dina' },
  { id: 'h-03', en: 'Fresh', idn: 'Segar', phonetic: '/freʃ/', partOfSpeech: 'adjective', region: 'harbor', example: 'These oranges are fresh from the orchard.', exampleId: 'Jeruk ini segar langsung dari kebun.', propTag: 'Market Stall', npcId: 'dina' },
  { id: 'h-04', en: 'Receipt', idn: 'Struk / nota pembayaran', phonetic: '/rɪˈsiːt/', partOfSpeech: 'noun', region: 'harbor', example: 'May I have a receipt, please?', exampleId: 'Boleh saya minta struknya?', propTag: 'Market Stall', npcId: 'dina' },
  { id: 'h-05', en: 'Straight ahead', idn: 'Lurus ke depan', phonetic: '/streɪt əˈhed/', partOfSpeech: 'phrase', region: 'harbor', example: 'The Rainbow Stairway is straight ahead.', exampleId: 'Tangga Pelangi ada lurus ke depan.', propTag: 'Market Price Board', npcId: 'sari' },
  { id: 'h-06', en: 'Turn left', idn: 'Belok kiri', phonetic: '/tɜːrn left/', partOfSpeech: 'phrase', region: 'harbor', example: 'Turn left at the fountain for the Academy.', exampleId: 'Belok kiri di air mancur menuju Akademi.', propTag: 'Market Price Board', npcId: 'sari' },
  { id: 'h-07', en: 'Journey', idn: 'Perjalanan', phonetic: '/ˈdʒɜːr.ni/', partOfSpeech: 'noun', region: 'harbor', example: 'Enjoy your learning journey across the city!', exampleId: 'Nikmati perjalanan belajarmu melintasi kota!', propTag: 'Market Price Board', npcId: 'sari' },
  { id: 'h-08', en: 'Compass', idn: 'Kompas', phonetic: '/ˈkʌm.pəs/', partOfSpeech: 'noun', region: 'harbor', example: 'A compass always points toward the north.', exampleId: 'Kompas selalu menunjuk ke arah utara.', propTag: 'Market Price Board', npcId: 'sari' },
  { id: 'h-09', en: 'Schedule', idn: 'Jadwal', phonetic: '/ˈʃed.juːl/', partOfSpeech: 'noun', region: 'harbor', example: 'Let us check the ferry schedule before noon.', exampleId: 'Mari cek jadwal feri sebelum tengah hari.', propTag: 'City Direction Post', npcId: 'sari' },
  { id: 'h-10', en: 'Affordable', idn: 'Terjangkau', phonetic: '/əˈfɔːr.də.bəl/', partOfSpeech: 'adjective', region: 'harbor', example: 'The street snacks here are delicious and affordable.', exampleId: 'Camilan jalanan di sini lezat dan terjangkau.', propTag: 'City Direction Post', npcId: 'dina' },
  { id: 'h-11', en: 'Crosswalk', idn: 'Penyeberangan jalan', phonetic: '/ˈkrɒs.wɔːk/', partOfSpeech: 'noun', region: 'harbor', example: 'Always use the crosswalk on busy city streets.', exampleId: 'Selalu gunakan penyeberangan di jalan kota yang ramai.', propTag: 'City Direction Post', npcId: 'sari' },
  { id: 'h-12', en: 'Order', idn: 'Memesan / pesanan', phonetic: '/ˈɔːr.dər/', partOfSpeech: 'verb', region: 'harbor', example: 'Could I order two cups of iced tea, please?', exampleId: 'Boleh saya memesan dua gelas es teh?', propTag: 'City Direction Post', npcId: 'dina' },

  // ── MYSTIC FOREST (forest) — 12 entries ─────────────────────────────────
  { id: 'f-01', en: 'Peaceful', idn: 'Damai / tenang', phonetic: '/ˈpiːs.fəl/', partOfSpeech: 'adjective', region: 'forest', example: 'The stone bridge looks peaceful at dusk.', exampleId: 'Jembatan batu itu tampak damai saat senja.', propTag: 'Riverbank Camp', npcId: 'arif' },
  { id: 'f-02', en: 'Breeze', idn: 'Angin sepoi-sepoi', phonetic: '/briːz/', partOfSpeech: 'noun', region: 'forest', example: 'A cool breeze moves through the tall pines.', exampleId: 'Angin sepoi-sepoi berhembus melewati pinus tinggi.', propTag: 'Riverbank Camp', npcId: 'arif' },
  { id: 'f-03', en: 'Glowing', idn: 'Bercahaya lembut', phonetic: '/ˈɡləʊ.ɪŋ/', partOfSpeech: 'adjective', region: 'forest', example: 'Glowing fireflies dance above the river.', exampleId: 'Kunang-kunang bercahaya menari di atas sungai.', propTag: 'Riverbank Camp', npcId: 'arif' },
  { id: 'f-04', en: 'Bridge', idn: 'Jembatan', phonetic: '/brɪdʒ/', partOfSpeech: 'noun', region: 'forest', example: 'Cross the bridge to reach the Mystic Forest.', exampleId: 'Seberangi jembatan untuk mencapai Hutan Mistik.', propTag: 'Riverbank Camp', npcId: 'arif' },
  { id: 'f-05', en: 'Lantern', idn: 'Lentera', phonetic: '/ˈlæn.tərn/', partOfSpeech: 'noun', region: 'forest', example: 'Warm lanterns light the forest path at night.', exampleId: 'Lentera hangat menerangi jalan hutan di malam hari.', propTag: 'Mystic Bridge Lantern', npcId: 'arif' },
  { id: 'f-06', en: 'Stream', idn: 'Aliran sungai kecil', phonetic: '/striːm/', partOfSpeech: 'noun', region: 'forest', example: 'Clear water rushes gently down the stream.', exampleId: 'Air jernih mengalir lembut di sepanjang sungai kecil.', propTag: 'Mystic Bridge Lantern', npcId: 'arif' },
  { id: 'f-07', en: 'Whisper', idn: 'Berbisik', phonetic: '/ˈwɪs.pər/', partOfSpeech: 'verb', region: 'forest', example: 'The ferns seem to whisper when the wind blows.', exampleId: 'Pakis-pakis tampak berbisik saat angin bertiup.', propTag: 'Mystic Bridge Lantern', npcId: 'arif' },
  { id: 'f-08', en: 'Ancient', idn: 'Kuno / sangat tua', phonetic: '/ˈeɪn.ʃənt/', partOfSpeech: 'adjective', region: 'forest', example: 'Ancient oak trees protect the woodland creatures.', exampleId: 'Pohon ek kuno melindungi makhluk hutan.', propTag: 'Mystic Bridge Lantern', npcId: 'arif' },
  { id: 'f-09', en: 'Firefly', idn: 'Kunang-kunang', phonetic: '/ˈfaɪər.flaɪ/', partOfSpeech: 'noun', region: 'forest', example: 'A bright firefly landed near the reeds.', exampleId: 'Seekor kunang-kunang terang hinggap di dekat alang-alang.', propTag: 'Firefly Grove Totem', npcId: 'arif' },
  { id: 'f-10', en: 'Protect', idn: 'Melindungi', phonetic: '/prəˈtekt/', partOfSpeech: 'verb', region: 'forest', example: 'We must protect clean rivers and green forests.', exampleId: 'Kita harus melindungi sungai bersih dan hutan hijau.', propTag: 'Firefly Grove Totem', npcId: 'arif' },
  { id: 'f-11', en: 'Explore', idn: 'Menjelajahi', phonetic: '/ɪkˈsplɔːr/', partOfSpeech: 'verb', region: 'forest', example: 'Brave learners love to explore new trails.', exampleId: 'Pelajar berani senang menjelajahi jalur baru.', propTag: 'Firefly Grove Totem', npcId: 'arif' },
  { id: 'f-12', en: 'Shade', idn: 'Keteduhan / bayangan pohon', phonetic: '/ʃeɪd/', partOfSpeech: 'noun', region: 'forest', example: 'Let us rest in the cool shade of the willow.', exampleId: 'Mari beristirahat di keteduhan pohon willow yang sejuk.', propTag: 'Firefly Grove Totem', npcId: 'arif' },

  // ── KNOWLEDGE ACADEMY (academy) — 12 entries ────────────────────────────
  { id: 'a-01', en: 'Always', idn: 'Selalu', phonetic: '/ˈɔːl.weɪz/', partOfSpeech: 'adverb', region: 'academy', example: 'She always studies before taking a quiz.', exampleId: 'Dia selalu belajar sebelum mengerjakan kuis.', propTag: 'Academy Pavilion', npcId: 'clara' },
  { id: 'a-02', en: 'Curious', idn: 'Penasaran / ingin tahu', phonetic: '/ˈkjʊə.ri.əs/', partOfSpeech: 'adjective', region: 'academy', example: 'Curious learners ask thoughtful questions.', exampleId: 'Pelajar yang ingin tahu mengajukan pertanyaan bermutu.', propTag: 'Academy Pavilion', npcId: 'clara' },
  { id: 'a-03', en: 'Practice', idn: 'Berlatih', phonetic: '/ˈpræk.tɪs/', partOfSpeech: 'verb', region: 'academy', example: 'Daily practice makes English feel natural.', exampleId: 'Berlatih setiap hari membuat bahasa Inggris terasa alami.', propTag: 'Academy Pavilion', npcId: 'clara' },
  { id: 'a-04', en: 'Because', idn: 'Karena', phonetic: '/bɪˈkɒz/', partOfSpeech: 'phrase', region: 'academy', example: 'I love reading because it shares new ideas.', exampleId: 'Saya suka membaca karena membagikan ide-ide baru.', propTag: 'Academy Pavilion', npcId: 'clara' },
  { id: 'a-05', en: 'Sentence', idn: 'Kalimat', phonetic: '/ˈsen.təns/', partOfSpeech: 'noun', region: 'academy', example: 'Every complete sentence needs a subject and a verb.', exampleId: 'Setiap kalimat lengkap memerlukan subjek dan kata kerja.', propTag: 'Grammar Rune Pillar', npcId: 'clara' },
  { id: 'a-06', en: 'Grammar', idn: 'Tata bahasa', phonetic: '/ˈɡræm.ər/', partOfSpeech: 'noun', region: 'academy', example: 'Clear grammar helps listeners understand you fast.', exampleId: 'Tata bahasa yang jelas membantu pendengar cepat mengerti.', propTag: 'Grammar Rune Pillar', npcId: 'clara' },
  { id: 'a-07', en: 'Carefully', idn: 'Dengan teliti / hati-hati', phonetic: '/ˈkeər.fəl.i/', partOfSpeech: 'adverb', region: 'academy', example: 'Read each question carefully before choosing.', exampleId: 'Bacalah setiap pertanyaan dengan teliti sebelum memilih.', propTag: 'Grammar Rune Pillar', npcId: 'clara' },
  { id: 'a-08', en: 'Explain', idn: 'Menjelaskan', phonetic: '/ɪkˈspleɪn/', partOfSpeech: 'verb', region: 'academy', example: 'Could you explain that rule one more time?', exampleId: 'Bisakah kamu menjelaskan aturan itu sekali lagi?', propTag: 'Grammar Rune Pillar', npcId: 'clara' },
  { id: 'a-09', en: 'Library', idn: 'Perpustakaan', phonetic: '/ˈlaɪ.brər.i/', partOfSpeech: 'noun', region: 'academy', example: 'The academy library holds stories from everywhere.', exampleId: 'Perpustakaan akademi menyimpan cerita dari mana-mana.', propTag: 'Scholars Reading Desk', npcId: 'clara' },
  { id: 'a-10', en: 'Discover', idn: 'Menemukan', phonetic: '/dɪˈskʌv.ər/', partOfSpeech: 'verb', region: 'academy', example: 'Open a new chapter to discover fresh words.', exampleId: 'Buka bab baru untuk menemukan kata-kata segar.', propTag: 'Scholars Reading Desk', npcId: 'clara' },
  { id: 'a-11', en: 'Improve', idn: 'Meningkatkan / berkembang', phonetic: '/ɪmˈpruːv/', partOfSpeech: 'verb', region: 'academy', example: 'Listening every day will improve your accent.', exampleId: 'Mendengarkan setiap hari akan meningkatkan aksenmu.', propTag: 'Scholars Reading Desk', npcId: 'clara' },
  { id: 'a-12', en: 'Confident', idn: 'Percaya diri', phonetic: '/ˈkɒn.fɪ.dənt/', partOfSpeech: 'adjective', region: 'academy', example: 'Speak slowly and stay confident when presenting.', exampleId: 'Berbicaralah pelan dan tetap percaya diri saat presentasi.', propTag: 'Scholars Reading Desk', npcId: 'clara' },

  // ── SKY ISLAND (sky) — 12 entries ───────────────────────────────────────
  { id: 's-01', en: 'Piece of cake', idn: 'Sangat mudah (idiom)', phonetic: '/piːs əv keɪk/', partOfSpeech: 'idiom', region: 'sky', example: 'After practicing, that quiz was a piece of cake.', exampleId: 'Setelah berlatih, kuis itu terasa sangat mudah.', propTag: 'Sky Sanctuary', npcId: 'kael' },
  { id: 's-02', en: 'Break a leg', idn: 'Semoga berhasil!', phonetic: '/breɪk ə leɡ/', partOfSpeech: 'idiom', region: 'sky', example: 'Break a leg on your English speech today!', exampleId: 'Semoga berhasil dengan pidato bahasa Inggrismu hari ini!', propTag: 'Sky Sanctuary', npcId: 'kael' },
  { id: 's-03', en: 'Under the weather', idn: 'Kurang enak badan', phonetic: '/ˈʌn.dər ðə ˈweð.ər/', partOfSpeech: 'idiom', region: 'sky', example: 'He stayed home because he felt under the weather.', exampleId: 'Dia tinggal di rumah karena merasa kurang enak badan.', propTag: 'Sky Sanctuary', npcId: 'kael' },
  { id: 's-04', en: 'Keep it up', idn: 'Pertahankan semangatmu!', phonetic: '/kiːp ɪt ʌp/', partOfSpeech: 'idiom', region: 'sky', example: 'Awesome pronunciation! Keep it up!', exampleId: 'Pelafalan yang hebat! Pertahankan!', propTag: 'Sky Sanctuary', npcId: 'kael' },
  { id: 's-05', en: 'Once in a blue moon', idn: 'Sangat jarang terjadi', phonetic: '/wʌns ɪn ə bluː muːn/', partOfSpeech: 'idiom', region: 'sky', example: 'Snow falls on tropical islands once in a blue moon.', exampleId: 'Salju turun di pulau tropis sangat jarang terjadi.', propTag: 'Cloud Gate Tablet', npcId: 'kael' },
  { id: 's-06', en: 'Horizon', idn: 'Cakrawala', phonetic: '/həˈraɪ.zən/', partOfSpeech: 'noun', region: 'sky', example: 'Golden clouds glow across the far horizon.', exampleId: 'Awan keemasan bersinar di sepanjang cakrawala jauh.', propTag: 'Cloud Gate Tablet', npcId: 'kael' },
  { id: 's-07', en: 'Courage', idn: 'Keberanian', phonetic: '/ˈkʌr.ɪdʒ/', partOfSpeech: 'noun', region: 'sky', example: 'Speaking a new language takes courage and patience.', exampleId: 'Berbicara bahasa baru butuh keberanian dan kesabaran.', propTag: 'Cloud Gate Tablet', npcId: 'kael' },
  { id: 's-08', en: 'Inspire', idn: 'Menginspirasi', phonetic: '/ɪnˈspaɪər/', partOfSpeech: 'verb', region: 'sky', example: 'Kind mentors inspire students to dream bigger.', exampleId: 'Mentor yang ramah menginspirasi siswa bermimpi lebih besar.', propTag: 'Cloud Gate Tablet', npcId: 'kael' },
  { id: 's-09', en: 'Fluency', idn: 'Kefasihan', phonetic: '/ˈfluː.ən.si/', partOfSpeech: 'noun', region: 'sky', example: 'Real fluency grows from steady daily speaking.', exampleId: 'Kefasihan sejati tumbuh dari latihan bicara harian.', propTag: 'Guardian Star Altar', npcId: 'kael' },
  { id: 's-10', en: 'Achievement', idn: 'Pencapaian', phonetic: '/əˈtʃiːv.mənt/', partOfSpeech: 'noun', region: 'sky', example: 'Reaching Sky Island is a proud achievement!', exampleId: 'Mencapai Pulau Langit adalah pencapaian membanggakan!', propTag: 'Guardian Star Altar', npcId: 'kael' },
  { id: 's-11', en: 'On cloud nine', idn: 'Sangat bahagia', phonetic: '/ɒn klaʊd naɪn/', partOfSpeech: 'idiom', region: 'sky', example: 'She was on cloud nine after winning the prize.', exampleId: 'Dia sangat bahagia setelah memenangkan hadiah itu.', propTag: 'Guardian Star Altar', npcId: 'kael' },
  { id: 's-12', en: 'Mastery', idn: 'Penguasaan penuh', phonetic: '/ˈmɑː.stər.i/', partOfSpeech: 'noun', region: 'sky', example: 'True mastery mixes listening, reading, and speaking.', exampleId: 'Penguasaan sejati memadukan menyimak, membaca, dan bicara.', propTag: 'Guardian Star Altar', npcId: 'kael' },
];

export const STARTER_DECK_IDS: string[] = ['v-01', 'v-02', 'v-03', 'v-04'];

/**
 * Legacy v1/v2 vocab ID aliases so existing localStorage saves preserve learned words cleanly.
 */
export const LEGACY_VOCAB_ALIASES: Record<string, string> = {
  'budi-1': 'v-01',
  'budi-2': 'v-02',
  'budi-3': 'v-03',
  'budi-4': 'v-04',
  'clara-1': 'a-01',
  'clara-2': 'a-02',
  'clara-3': 'a-03',
  'clara-4': 'a-04',
  'dina-1': 'h-01',
  'dina-2': 'h-02',
  'dina-3': 'h-03',
  'dina-4': 'h-04',
  'arif-1': 'f-01',
  'arif-2': 'f-02',
  'arif-3': 'f-03',
  'arif-4': 'f-04',
  'sari-1': 'h-05',
  'sari-2': 'h-06',
  'sari-3': 'h-07',
  'sari-4': 'h-08',
  'kael-1': 's-01',
  'kael-2': 's-02',
  'kael-3': 's-03',
  'kael-4': 's-04',
};

export const VALID_VOCAB_IDS = new Set(VOCABULARY_60.map((v) => v.id));

export function getVocabById(id: string): VocabItem | undefined {
  const mapped = LEGACY_VOCAB_ALIASES[id] ?? id;
  return VOCABULARY_60.find((v) => v.id === mapped);
}

export function getVocabForNpc(npcId: string): VocabItem[] {
  return VOCABULARY_60.filter((v) => v.npcId === npcId);
}

export function getVocabForRegion(region: RegionId): VocabItem[] {
  return VOCABULARY_60.filter((v) => v.region === region);
}
