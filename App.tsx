
import React, { useState, useEffect } from 'react';
import { WordEntry, WordSet, Language } from './types';
import { lookupWord, buildSentence, generateTopicVocabulary } from './services/geminiService';
import { WordDisplay } from './components/SlideRenderer';
import { LearningSession } from './components/LearningSession';
import { Search, Book, Library, Loader2, Sparkles, X, AlertCircle, Globe, Plus, Folder, FolderOpen, Trash2, PenTool, RefreshCw, GraduationCap, Languages, DownloadCloud, ChevronRight, Eye, CheckCircle2, ArrowRight, BrainCircuit } from 'lucide-react';

// Pre-defined Collections Configuration
const FEATURED_COLLECTIONS = [
  { id: 'ielts-people', title: 'IELTS Speaking: People', topic: 'People, Personality, and Relationships', lang: 'EN', level: 'IELTS Band 6.5+', color: 'indigo' },
  { id: 'ielts-events', title: 'IELTS Speaking: Events', topic: 'Memorable Events and Celebrations', lang: 'EN', level: 'IELTS Band 6.5+', color: 'purple' },
  { id: 'ielts-ent', title: 'IELTS Speaking: Entertainment', topic: 'Movies, Music, and Hobbies', lang: 'EN', level: 'IELTS Band 6.5+', color: 'pink' },
  { id: 'topik-shop', title: 'TOPIK 1: Shopping', topic: 'Shopping and Daily Necessities', lang: 'KR', level: 'TOPIK Level 1', color: 'red' },
  { id: 'topik-intro', title: 'TOPIK 1: Self-introduction', topic: 'Self-introduction and Greetings', lang: 'KR', level: 'TOPIK Level 1', color: 'orange' },
];

// Preset Data Storage
const PRESET_VOCABULARY: Record<string, Omit<WordEntry, 'id' | 'addedAt' | 'setId'>[]> = {
  'ielts-people': [
    { word: "Ambitious", phonetic: "æmˈbɪʃ.əs", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Có tham vọng', definitionEn: 'Having or showing a strong desire and determination to succeed.', example: 'He is very ambitious and hopes to run his own company one day.' }], fixedPhrases: ["Ambitious plan"], wordFamily: ["Ambition"] },
    { word: "Generous", phonetic: "ˈdʒen.ər.əs", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Hào phóng', definitionEn: 'Willing to give and share unstintingly.', example: 'She is generous with her time and money.' }], fixedPhrases: ["Generous donation"], wordFamily: ["Generosity"] },
    { word: "Reliable", phonetic: "rɪˈlaɪ.ə.bəl", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Đáng tin cậy', definitionEn: 'Consistently good in quality or performance; able to be trusted.', example: 'I need a reliable car for my commute.' }], fixedPhrases: [], wordFamily: ["Rely", "Reliability"] },
    { word: "Acquaintance", phonetic: "əˈkweɪn.təns", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người quen', definitionEn: 'A person one knows slightly, but who is not a close friend.', example: 'He is just an acquaintance, not a close friend.' }], fixedPhrases: ["Nodding acquaintance"], wordFamily: ["Acquaint"] },
    { word: "Colleague", phonetic: "ˈkɒl.iːɡ", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Đồng nghiệp', definitionEn: 'A person with whom one works, especially in a profession or business.', example: 'I am going out for dinner with some colleagues.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Sibling", phonetic: "ˈsɪb.lɪŋ", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Anh chị em ruột', definitionEn: 'Each of two or more children or offspring having one or both parents in common.', example: 'Do you have any siblings?' }], fixedPhrases: ["Sibling rivalry"], wordFamily: [] },
    { word: "Introvert", phonetic: "ˈɪn.trə.vɜːt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người hướng nội', definitionEn: 'A shy, reticent person.', example: 'As an introvert, she prefers reading to partying.' }], fixedPhrases: [], wordFamily: ["Introverted"] },
    { word: "Extrovert", phonetic: "ˈek.strə.vɜːt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người hướng ngoại', definitionEn: 'An outgoing, socially confident person.', example: 'He is a total extrovert and loves meeting new people.' }], fixedPhrases: [], wordFamily: ["Extroverted"] },
    { word: "Optimist", phonetic: "ˈɒp.tɪ.mɪst", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người lạc quan', definitionEn: 'A person who tends to be hopeful and confident about the future.', example: 'She is an optimist who always sees the bright side.' }], fixedPhrases: [], wordFamily: ["Optimism", "Optimistic"] },
    { word: "Pessimist", phonetic: "ˈpes.ɪ.mɪst", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người bi quan', definitionEn: 'A person who tends to see the worst aspect of things.', example: 'Don’t be such a pessimist; everything will be fine.' }], fixedPhrases: [], wordFamily: ["Pessimism"] },
    { word: "Bond", phonetic: "bɒnd", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Mối liên kết', definitionEn: 'A relationship between people or groups based on shared feelings, interests, or experiences.', example: 'There is a strong bond between the two brothers.' }], fixedPhrases: ["Bond with someone"], wordFamily: ["Bonding"] },
    { word: "Upbringing", phonetic: "ˈʌpˌbrɪŋ.ɪŋ", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Sự nuôi dạy', definitionEn: 'The treatment and instruction received by a child from its parents throughout its childhood.', example: 'He had a strict upbringing.' }], fixedPhrases: [], wordFamily: ["Bring up"] },
    { word: "Inherit", phonetic: "ɪnˈher.ɪt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Thừa hưởng', definitionEn: 'Derive (a quality, characteristic, or predisposition) genetically from one\'s parents or ancestors.', example: 'She inherited her mother\'s blue eyes.' }], fixedPhrases: [], wordFamily: ["Inheritance"] },
    { word: "Resemble", phonetic: "rɪˈzem.bəl", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Giống', definitionEn: 'Have qualities or features, especially those of appearance, in common with (someone or something).', example: 'You resemble your father very closely.' }], fixedPhrases: [], wordFamily: ["Resemblance"] },
    { word: "Temperament", phonetic: "ˈtem.prə.mənt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tính khí', definitionEn: 'A person\'s or animal\'s nature, especially as it permanently affects their behavior.', example: 'She has a very calm temperament.' }], fixedPhrases: [], wordFamily: ["Temperamental"] },
    { word: "Stubborn", phonetic: "ˈstʌb.ən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Bướng bỉnh', definitionEn: 'Having or showing dogged determination not to change one\'s attitude or position.', example: 'He is too stubborn to admit he was wrong.' }], fixedPhrases: ["Stubborn as a mule"], wordFamily: ["Stubbornness"] },
    { word: "Sympathetic", phonetic: "ˌsɪm.pəˈθet.ɪk", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Thông cảm', definitionEn: 'Feeling, showing, or expressing sympathy.', example: 'She was very sympathetic when I lost my job.' }], fixedPhrases: [], wordFamily: ["Sympathy"] },
    { word: "Empathy", phonetic: "ˈem.pə.θi", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Sự đồng cảm', definitionEn: 'The ability to understand and share the feelings of another.', example: 'Having empathy helps you understand how other people feel.' }], fixedPhrases: [], wordFamily: ["Empathize"] },
    { word: "Charismatic", phonetic: "ˌkær.ɪzˈmæt.ɪk", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Cuốn hút, có uy tín', definitionEn: 'Exercising a compelling charm that inspires devotion in others.', example: 'He is a charismatic leader.' }], fixedPhrases: [], wordFamily: ["Charisma"] },
    { word: "Considerate", phonetic: "kənˈsɪd.ər.ət", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Chu đáo', definitionEn: 'Careful not to cause inconvenience or hurt to others.', example: 'It was very considerate of you to bring me a coat.' }], fixedPhrases: [], wordFamily: ["Consideration"] }
  ],
  'ielts-events': [
    { word: "Occasion", phonetic: "əˈkeɪ.ʒən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Dịp', definitionEn: 'A particular time or instance of an event.', example: 'We met on several occasions.' }], fixedPhrases: ["Special occasion"], wordFamily: [] },
    { word: "Anniversary", phonetic: "ˌæn.ɪˈvɜː.sər.i", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Lễ kỷ niệm', definitionEn: 'The date on which an event took place in a previous year.', example: 'They celebrated their 50th wedding anniversary.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Celebration", phonetic: "ˌsel.əˈbreɪ.ʃən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Sự ăn mừng', definitionEn: 'The action of marking one\'s pleasure at an important event.', example: 'The birthday celebration was a success.' }], fixedPhrases: ["In celebration of"], wordFamily: ["Celebrate"] },
    { word: "Ceremony", phonetic: "ˈser.ɪ.mə.ni", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Nghi lễ', definitionEn: 'A formal religious or public occasion.', example: 'The opening ceremony was spectacular.' }], fixedPhrases: ["Master of ceremonies"], wordFamily: ["Ceremonial"] },
    { word: "Festival", phonetic: "ˈfes.tɪ.vəl", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Lễ hội', definitionEn: 'A day or period of celebration, typically a religious commemoration.', example: 'The city holds a music festival every summer.' }], fixedPhrases: [], wordFamily: ["Festive"] },
    { word: "Gathering", phonetic: "ˈɡæð.ər.ɪŋ", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Buổi tụ tập', definitionEn: 'An assembly or meeting, especially a social or festive one.', example: 'It was a small family gathering.' }], fixedPhrases: [], wordFamily: ["Gather"] },
    { word: "Memorable", phonetic: "ˈmem.ər.ə.bəl", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Đáng nhớ', definitionEn: 'Worth remembering or easily remembered.', example: 'It was a truly memorable experience.' }], fixedPhrases: [], wordFamily: ["Memory"] },
    { word: "Unforgettable", phonetic: "ˌʌn.fəˈɡet.ə.bəl", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Không thể quên', definitionEn: 'Impossible to forget; very memorable.', example: 'The trip to Paris was unforgettable.' }], fixedPhrases: [], wordFamily: ["Forget"] },
    { word: "Atmosphere", phonetic: "ˈæt.mə.sfɪər", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Bầu không khí', definitionEn: 'The pervading tone or mood of a place, situation, or work of art.', example: 'The restaurant has a relaxed atmosphere.' }], fixedPhrases: [], wordFamily: ["Atmospheric"] },
    { word: "Decorate", phonetic: "ˈdek.ə.reɪt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Trang trí', definitionEn: 'Make (something) look more attractive by adding extra items or images to it.', example: 'They decorated the room with balloons.' }], fixedPhrases: [], wordFamily: ["Decoration"] },
    { word: "Tradition", phonetic: "trəˈdɪʃ.ən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Truyền thống', definitionEn: 'The transmission of customs or beliefs from generation to generation.', example: 'It is a tradition to eat turkey on Thanksgiving.' }], fixedPhrases: [], wordFamily: ["Traditional"] },
    { word: "Custom", phonetic: "ˈkʌs.təm", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phong tục', definitionEn: 'A traditional and widely accepted way of behaving.', example: 'It is a local custom to take off shoes before entering a house.' }], fixedPhrases: [], wordFamily: ["Customary"] },
    { word: "Participate", phonetic: "pɑːˈtɪs.ɪ.peɪt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Tham gia', definitionEn: 'Take part in an action or endeavour.', example: 'Everyone is encouraged to participate in the discussion.' }], fixedPhrases: [], wordFamily: ["Participant"] },
    { word: "Host", phonetic: "həʊst", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Đăng cai, tổ chức', definitionEn: 'Act as host at (an event) or for (a television or radio programme).', example: 'The city will host the next Olympics.' }], fixedPhrases: ["Play host to"], wordFamily: [] },
    { word: "Guest", phonetic: "ɡest", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Khách mời', definitionEn: 'A person who is invited to visit the home of or take part in a function organized by another.', example: 'He was a special guest at the party.' }], fixedPhrases: ["Guest list"], wordFamily: [] },
    { word: "Venue", phonetic: "ˈven.juː", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Địa điểm tổ chức', definitionEn: 'The place where something happens, especially an organized event.', example: 'The stadium is the perfect venue for the concert.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Reception", phonetic: "rɪˈsep.ʃən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tiệc chiêu đãi', definitionEn: 'A formal social occasion held to welcome someone or to celebrate a particular event.', example: 'We attended a wedding reception.' }], fixedPhrases: [], wordFamily: ["Receive"] },
    { word: "Commemorate", phonetic: "kəˈmem.ə.reɪt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Tưởng nhớ', definitionEn: 'Recall and show respect for (someone or something).', example: 'The statue was built to commemorate the soldiers.' }], fixedPhrases: [], wordFamily: ["Commemoration"] },
    { word: "Fireworks", phonetic: "ˈfaɪə.wɜːks", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Pháo hoa', definitionEn: 'A device containing gunpowder and other combustible chemicals that causes a spectacular explosion.', example: 'We watched the fireworks display at midnight.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Parade", phonetic: "pəˈreɪd", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Cuộc diễu hành', definitionEn: 'A public procession, especially one celebrating a special day or event.', example: 'The victory parade went through the city center.' }], fixedPhrases: [], wordFamily: [] }
  ],
  'ielts-ent': [
    { word: "Genre", phonetic: "ˈʒɑ̃ː.rə", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Thể loại', definitionEn: 'A category of artistic composition, as in music or literature.', example: 'My favorite movie genre is science fiction.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Thriller", phonetic: "ˈθrɪl.ər", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phim/truyện giật gân', definitionEn: 'A novel, play, or movie with an exciting plot, typically involving crime or espionage.', example: 'That psychological thriller kept me on the edge of my seat.' }], fixedPhrases: [], wordFamily: ["Thrill"] },
    { word: "Comedy", phonetic: "ˈkɒm.ə.di", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Hài kịch', definitionEn: 'Professional entertainment consisting of jokes and sketches.', example: 'We went to a stand-up comedy show.' }], fixedPhrases: [], wordFamily: ["Comedian"] },
    { word: "Documentary", phonetic: "ˌdɒk.jəˈmen.tər.i", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phim tài liệu', definitionEn: 'A movie or a television or radio program that provides a factual record or report.', example: 'I watched a documentary about marine life.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Performance", phonetic: "pəˈfɔː.məns", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Màn trình diễn', definitionEn: 'An act of staging or presenting a play, concert, or other form of entertainment.', example: 'Her performance in the play was outstanding.' }], fixedPhrases: [], wordFamily: ["Perform"] },
    { word: "Audience", phonetic: "ˈɔː.di.əns", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Khán giả', definitionEn: 'The assembled spectators or listeners at a public event.', example: 'The audience clapped enthusiastically.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Spectator", phonetic: "spekˈteɪ.tər", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Người xem (thể thao)', definitionEn: 'A person who watches at a show, game, or other event.', example: 'Thousands of spectators watched the match.' }], fixedPhrases: ["Spectator sport"], wordFamily: [] },
    { word: "Exhibition", phonetic: "ˌek.sɪˈbɪʃ.ən", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Triển lãm', definitionEn: 'A public display of works of art or items of interest.', example: 'There is a new art exhibition at the gallery.' }], fixedPhrases: [], wordFamily: ["Exhibit"] },
    { word: "Gallery", phonetic: "ˈɡæl.ər.i", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phòng trưng bày', definitionEn: 'A room or building for the display or sale of works of art.', example: 'We visited a contemporary art gallery.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Pastime", phonetic: "ˈpɑːs.taɪm", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Trò giải trí', definitionEn: 'An activity that someone does regularly for enjoyment rather than work.', example: 'Gardening is her favorite pastime.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Leisure", phonetic: "ˈleʒ.ər", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Thời gian rỗi', definitionEn: 'Use of free time for enjoyment.', example: 'He spends his leisure time playing golf.' }], fixedPhrases: ["Leisure activity"], wordFamily: [] },
    { word: "Hobby", phonetic: "ˈhɒb.i", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Sở thích', definitionEn: 'An activity done regularly in one\'s leisure time for pleasure.', example: 'Collecting stamps is a popular hobby.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Rehearse", phonetic: "rɪˈhɜːs", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Diễn tập', definitionEn: 'Practice (a play, piece of music, or other work) for later public performance.', example: 'The band is rehearsing for their tour.' }], fixedPhrases: [], wordFamily: ["Rehearsal"] },
    { word: "Scenery", phonetic: "ˈsiː.nər.i", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phong cảnh', definitionEn: 'The natural features of a landscape considered in terms of their appearance.', example: 'The mountain scenery was breathtaking.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Soundtrack", phonetic: "ˈsaʊnd.træk", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Nhạc phim', definitionEn: 'A recording of the musical accompaniment to a movie.', example: 'The movie has an amazing soundtrack.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Plot", phonetic: "plɒt", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Cốt truyện', definitionEn: 'The main events of a play, novel, movie, or similar work.', example: 'The plot was very complicated.' }], fixedPhrases: ["Plot twist"], wordFamily: [] },
    { word: "Cast", phonetic: "kɑːst", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Dàn diễn viên', definitionEn: 'The actors taking part in a play, film, or other production.', example: 'The movie features a star-studded cast.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Blockbuster", phonetic: "ˈblɒkˌbʌs.tər", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phim bom tấn', definitionEn: 'A thing of great power or size, in particular a movie, book, or other product that is a great commercial success.', example: 'The new Marvel movie is a huge blockbuster.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Broadcast", phonetic: "ˈbrɔːd.kɑːst", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Phát sóng', definitionEn: 'Transmit (a program or some information) by radio or television.', example: 'The ceremony was broadcast live.' }], fixedPhrases: [], wordFamily: [] },
    { word: "Streaming", phonetic: "ˈstriː.mɪŋ", type: 'word', language: 'EN', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Phát trực tuyến', definitionEn: 'A method of transmitting or receiving data (especially video and audio material) over a computer network.', example: 'Streaming services have changed how we watch TV.' }], fixedPhrases: [], wordFamily: ["Stream"] }
  ],
  'topik-shop': [
    { word: "사다", phonetic: "sa-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Mua', definitionEn: 'To buy', example: '저는 새 옷을 샀어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "팔다", phonetic: "pal-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Bán', definitionEn: 'To sell', example: '이 가게에서는 과일을 팔아요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "가격", phonetic: "ga-gyeok", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Giá cả', definitionEn: 'Price', example: '가격이 너무 비싸요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "돈", phonetic: "don", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tiền', definitionEn: 'Money', example: '돈을 많이 벌고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "현금", phonetic: "hyeon-geum", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tiền mặt', definitionEn: 'Cash', example: '현금으로 계산할게요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "카드", phonetic: "ka-deu", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Thẻ', definitionEn: 'Card', example: '카드로 결제해도 되나요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "비싸다", phonetic: "bi-ssa-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Đắt', definitionEn: 'Expensive', example: '이 가방은 너무 비싸요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "싸다", phonetic: "ssa-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Rẻ', definitionEn: 'Cheap', example: '이 시장은 물건이 싸요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "깎다", phonetic: "kkak-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Cắt, gọt, giảm giá', definitionEn: 'To cut, peel, discount', example: '조금만 깎아 주세요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "영수증", phonetic: "yeong-su-jeung", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Hóa đơn', definitionEn: 'Receipt', example: '영수증 주세요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "가게", phonetic: "ga-ge", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Cửa hàng', definitionEn: 'Store', example: '가게에 손님이 많아요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "시장", phonetic: "si-jang", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Chợ', definitionEn: 'Market', example: '어머니와 시장에 갔어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "백화점", phonetic: "baek-hwa-jeom", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Trung tâm thương mại', definitionEn: 'Department store', example: '백화점에서 옷을 샀어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "옷", phonetic: "ot", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Quần áo', definitionEn: 'Clothes', example: '예쁜 옷을 사고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "입어보다", phonetic: "i-beo-bo-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Mặc thử', definitionEn: 'To try on', example: '이 옷을 입어봐도 돼요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "사이즈", phonetic: "sa-i-je", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Kích cỡ', definitionEn: 'Size', example: '사이즈가 안 맞아요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "교환하다", phonetic: "gyo-hwan-ha-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Đổi', definitionEn: 'To exchange', example: '다른 색으로 교환하고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "환불하다", phonetic: "hwan-bul-ha-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Hoàn tiền', definitionEn: 'To refund', example: '마음에 안 들어서 환불했어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "물건", phonetic: "mul-geon", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Đồ vật, hàng hóa', definitionEn: 'Item, thing', example: '좋은 물건이 많아요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "점원", phonetic: "jeom-won", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Nhân viên bán hàng', definitionEn: 'Clerk', example: '점원이 친절해요.' }], fixedPhrases: [], wordFamily: [] }
  ],
  'topik-intro': [
    { word: "이름", phonetic: "i-reum", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tên', definitionEn: 'Name', example: '이름이 뭐예요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "나이", phonetic: "na-i", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tuổi', definitionEn: 'Age', example: '나이가 몇 살이에요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "나라", phonetic: "na-ra", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Đất nước', definitionEn: 'Country', example: '어느 나라 사람이에요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "고향", phonetic: "go-hyang", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Quê hương', definitionEn: 'Hometown', example: '제 고향은 서울이에요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "학생", phonetic: "hak-saeng", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Học sinh', definitionEn: 'Student', example: '저는 대학생이에요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "회사원", phonetic: "hoe-sa-won", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Nhân viên văn phòng', definitionEn: 'Office worker', example: '우리 형은 회사원이에요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "취미", phonetic: "chwi-mi", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Sở thích', definitionEn: 'Hobby', example: '제 취미는 영화 감상이에요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "살다", phonetic: "sal-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Sống', definitionEn: 'To live', example: '저는 베트남에 살아요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "만나다", phonetic: "man-na-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Gặp', definitionEn: 'To meet', example: '만나서 반가워요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "반갑다", phonetic: "ban-gap-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'adj', definitionVn: 'Vui mừng', definitionEn: 'Glad', example: '친구를 만나서 반가워요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "소개하다", phonetic: "so-gae-ha-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Giới thiệu', definitionEn: 'To introduce', example: '제 친구를 소개할게요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "가족", phonetic: "ga-jok", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Gia đình', definitionEn: 'Family', example: '가족이 몇 명이에요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "대학교", phonetic: "dae-hak-gyo", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Đại học', definitionEn: 'University', example: '저는 대학교에 다녀요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "전공", phonetic: "jeon-gong", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Chuyên ngành', definitionEn: 'Major', example: '제 전공은 한국어예요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "배우다", phonetic: "bae-u-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Học', definitionEn: 'To learn', example: '한국어를 배우고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "한국어", phonetic: "han-gu-geo", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Tiếng Hàn', definitionEn: 'Korean language', example: '한국어를 잘하고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "좋아하다", phonetic: "jo-a-ha-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Thích', definitionEn: 'To like', example: '무슨 음식을 좋아해요?' }], fixedPhrases: [], wordFamily: [] },
    { word: "여행", phonetic: "yeo-haeng", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Du lịch', definitionEn: 'Travel', example: '여행을 가고 싶어요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "꿈", phonetic: "kkum", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'noun', definitionVn: 'Giấc mơ', definitionEn: 'Dream', example: '제 꿈은 의사가 되는 거예요.' }], fixedPhrases: [], wordFamily: [] },
    { word: "되다", phonetic: "doe-da", type: 'word', language: 'KR', definitions: [{ id: '1', partOfSpeech: 'verb', definitionVn: 'Trở thành', definitionEn: 'To become', example: '선생님이 되고 싶어요.' }], fixedPhrases: [], wordFamily: [] }
  ]
};

const App: React.FC = () => {
  const [view, setView] = useState<'search' | 'notebook' | 'builder' | 'learning'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<WordEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showBilingual, setShowBilingual] = useState(false);
  const [targetLang, setTargetLang] = useState<Language>('EN');
  
  // Dynamic Level State: Maps to specific strings based on Lang
  const [userLevel, setUserLevel] = useState<string>('B1'); // Default for EN

  // Reset level when language changes
  useEffect(() => {
    if (targetLang === 'EN') setUserLevel('B1');
    else setUserLevel('1'); // TOPIK 1 default
  }, [targetLang]);
  
  // Sentence Builder State
  const [builderInput, setBuilderInput] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<WordEntry | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);

  // Notebook Data
  const [notebook, setNotebook] = useState<WordEntry[]>(() => {
    const saved = localStorage.getItem('lexivault_notebook');
    return saved ? JSON.parse(saved) : [];
  });

  // Word Sets Data
  const [wordSets, setWordSets] = useState<WordSet[]>(() => {
    const saved = localStorage.getItem('lexivault_sets');
    return saved ? JSON.parse(saved) : [];
  });

  // Notebook View State
  const [activeSetId, setActiveSetId] = useState<string | 'uncategorized'>('uncategorized');
  const [isCreatingSet, setIsCreatingSet] = useState(false);
  const [newSetName, setNewSetName] = useState('');
  
  // Preview State
  const [previewCollectionId, setPreviewCollectionId] = useState<string | null>(null);
  const [previewCache, setPreviewCache] = useState<Record<string, WordEntry[]>>({});
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Learning Mode State
  const [learningBatch, setLearningBatch] = useState<WordEntry[]>([]);

  // Persistence
  useEffect(() => {
    localStorage.setItem('lexivault_notebook', JSON.stringify(notebook));
  }, [notebook]);

  useEffect(() => {
    localStorage.setItem('lexivault_sets', JSON.stringify(wordSets));
  }, [wordSets]);

  // --- ACTIONS ---

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setSearchResult(null);
    setError(null);

    try {
      const result = await lookupWord(searchQuery, userLevel, targetLang);
      if (result) {
        setSearchResult(result);
      } else {
        setError(`No definitions found for "${searchQuery}". Please ensure it is a valid ${targetLang === 'KR' ? 'Korean' : 'English'} word.`);
      }
    } catch (error) {
      console.error(error);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleBuildSentence = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!builderInput.trim()) return;

    setIsBuilding(true);
    if (!generatedResult) setGeneratedResult(null); 
    setBuilderError(null);

    try {
      const sentenceText = await buildSentence(builderInput, userLevel, targetLang);
      
      const sentenceEntry: WordEntry = {
        id: Math.random().toString(36).substring(2, 9),
        word: sentenceText,
        phonetic: '',
        definitions: [],
        fixedPhrases: [],
        wordFamily: [],
        type: 'sentence',
        language: targetLang,
        addedAt: Date.now()
      };
      
      setGeneratedResult(sentenceEntry);
    } catch (err) {
      console.error(err);
      setBuilderError("Failed to generate sentence. Please try again.");
    } finally {
      setIsBuilding(false);
    }
  };

  const handleOpenPreview = async (collectionId: string) => {
    const collection = FEATURED_COLLECTIONS.find(c => c.id === collectionId);
    if (!collection) return;

    setPreviewCollectionId(collectionId);
    if (previewCache[collectionId]) {
      return;
    }
    
    // Use PRESET_VOCABULARY if available
    if (PRESET_VOCABULARY[collectionId]) {
       const presetWords: WordEntry[] = PRESET_VOCABULARY[collectionId].map(item => ({
           id: Math.random().toString(36).substring(2, 9),
           word: item.word,
           phonetic: item.phonetic,
           definitions: item.definitions.map((d: any) => ({ ...d, id: Math.random().toString(36).substring(2, 9) })),
           fixedPhrases: item.fixedPhrases,
           wordFamily: item.wordFamily,
           language: item.language as Language,
           type: 'word',
           addedAt: Date.now()
       }));
       
       setPreviewCache(prev => ({
         ...prev,
         [collectionId]: presetWords
       }));
       return;
    }
    
    // Fallback logic (AI) - intentionally left as dead code path unless new dynamic collections are added
    setIsLoadingPreview(true);
    try {
      const words = await generateTopicVocabulary(collection.topic, collection.level, collection.lang as Language);
      setPreviewCache(prev => ({
        ...prev,
        [collectionId]: words
      }));
    } catch (e) {
      console.error("Failed to fetch preview", e);
      setError("Failed to generate preview. Please try again.");
      setPreviewCollectionId(null);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewCollectionId) return;
    
    const existingSet = wordSets.find(s => s.sourceCollectionId === previewCollectionId);
    if (existingSet) {
        setPreviewCollectionId(null);
        setActiveSetId(existingSet.id);
        setView('notebook');
        return;
    }
    
    const collection = FEATURED_COLLECTIONS.find(c => c.id === previewCollectionId);
    const words = previewCache[previewCollectionId];
    
    if (!collection || !words) return;

    try {
      const newSet: WordSet = {
        id: Math.random().toString(36).substring(2, 9),
        name: collection.title,
        createdAt: Date.now(),
        sourceCollectionId: collection.id
      };

      const wordsWithSet = words.map(w => ({ ...w, setId: newSet.id, addedAt: Date.now() }));

      setWordSets(prev => [...prev, newSet]);
      setNotebook(prev => [...wordsWithSet, ...prev]);
      
      setPreviewCollectionId(null);
      setActiveSetId(newSet.id);
      setView('notebook');
    } catch (e) {
      console.error("Import failed", e);
    }
  };

  const saveWord = (entry: WordEntry, targetSetId?: string) => {
    const newEntry = { 
      ...entry, 
      addedAt: Date.now(),
      setId: targetSetId,
      language: targetLang
    };
    
    setNotebook(prev => [
      newEntry, 
      ...prev.filter(w => w.word.toLowerCase() !== entry.word.toLowerCase() || (w.type === 'sentence' && w.word !== entry.word))
    ]);
    
    setView('notebook');
    if (targetSetId) {
        setActiveSetId(targetSetId);
    } else {
        setActiveSetId('uncategorized');
    }
    
    setSearchResult(null);
    setSearchQuery('');
    setError(null);
    setGeneratedResult(null);
  };

  const removeWord = (id: string) => {
    setNotebook(prev => prev.filter(w => w.id !== id));
  };

  const moveWord = (wordId: string, targetSetId?: string) => {
    setNotebook(prev => prev.map(w => 
      w.id === wordId ? { ...w, setId: targetSetId } : w
    ));
  };

  // --- LEARNING MODE LOGIC ---

  const startLearning = () => {
    if (activeSetId === 'uncategorized') return;
    
    const candidates = notebook
      .filter(w => w.setId === activeSetId && w.type !== 'sentence')
      .sort((a, b) => (a.learningProgress || 0) - (b.learningProgress || 0)) 
      .slice(0, 5);
      
    if (candidates.length === 0) {
      alert("No words to learn in this set.");
      return;
    }
    
    setLearningBatch(candidates);
    setView('learning');
  };

  const handleLearningComplete = (completedIds: string[]) => {
    setNotebook(prev => prev.map(w => {
      if (completedIds.includes(w.id)) {
        const current = w.learningProgress || 0;
        return { ...w, learningProgress: Math.min(100, current + 30), lastLearnedAt: Date.now() };
      }
      return w;
    }));

    const allInSet = notebook.filter(w => w.setId === activeSetId && w.type !== 'sentence');
    const remaining = allInSet.filter(w => !completedIds.includes(w.id));
    if (remaining.length > 0) {
       setLearningBatch(remaining.slice(0, 5));
    } else {
       alert("You've reviewed all words! Returning to notebook.");
       setView('notebook');
    }
  };

  // --- SET MANAGEMENT ---

  const handleCreateSet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetName.trim()) return;
    
    const newSet: WordSet = {
      id: Math.random().toString(36).substring(2, 9),
      name: newSetName.trim(),
      createdAt: Date.now()
    };
    
    setWordSets([...wordSets, newSet]);
    setNewSetName('');
    setIsCreatingSet(false);
    setActiveSetId(newSet.id);
  };

  const handleDeleteSet = (setId: string) => {
    if (window.confirm("Delete this set? Words will be moved to Uncategorized.")) {
      setWordSets(prev => prev.filter(s => s.id !== setId));
      setNotebook(prev => prev.map(w => w.setId === setId ? { ...w, setId: undefined } : w));
      setActiveSetId('uncategorized');
    }
  };

  // --- HELPERS ---

  const getLevelOptions = () => {
    if (targetLang === 'EN') {
      return ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => ({ value: l, label: `CEFR ${l}` }));
    } else {
      return ['1', '2', '3', '4', '5', '6'].map(l => ({ value: l, label: `TOPIK ${l}` }));
    }
  };

  // --- FILTERING ---

  const filteredNotebook = notebook.filter(word => {
    if (activeSetId === 'uncategorized') return !word.setId || !wordSets.find(s => s.id === word.setId);
    return word.setId === activeSetId;
  });

  const activePreviewCollection = FEATURED_COLLECTIONS.find(c => c.id === previewCollectionId);
  const isCollectionImported = (colId: string) => wordSets.some(s => s.sourceCollectionId === colId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('search')}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${targetLang === 'KR' ? 'bg-red-700' : 'bg-indigo-600'}`}>
              <Book className="w-5 h-5 text-white" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight">LexiVault</span>
          </div>

          <div className="flex items-center gap-3">
             {/* Language Switcher */}
             <div className="flex bg-slate-900 rounded-lg p-1 border border-white/5 mr-2">
               <button 
                onClick={() => setTargetLang('EN')}
                className={`px-3 py-1 text-xs font-bold rounded transition-all ${targetLang === 'EN' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
               >
                 EN
               </button>
               <button 
                onClick={() => setTargetLang('KR')}
                className={`px-3 py-1 text-xs font-bold rounded transition-all ${targetLang === 'KR' ? 'bg-red-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
               >
                 KR
               </button>
             </div>

            {/* Level Selector */}
            <div className="relative group hidden sm:block">
              <GraduationCap className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={userLevel}
                onChange={(e) => setUserLevel(e.target.value)}
                className="appearance-none pl-9 pr-8 py-1.5 bg-slate-950 border border-slate-700 text-slate-300 rounded-md text-sm font-medium hover:border-slate-500 focus:outline-none cursor-pointer transition-colors"
                title="Select Proficiency Level"
              >
                {getLevelOptions().map(opt => (
                  <option key={opt.value} value={opt.value} className="bg-slate-900">{opt.label}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowBilingual(!showBilingual)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all border ${showBilingual ? 'bg-indigo-900/50 border-indigo-500 text-indigo-300' : 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'}`}
              title="Toggle Bilingual Definitions"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">{showBilingual ? 'VN + EN' : 'VN Only'}</span>
            </button>
            <div className="h-6 w-px bg-slate-800 mx-1"></div>
            <div className="flex bg-slate-900 p-1 rounded-lg border border-white/5">
              <button
                onClick={() => setView('search')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'search' ? (targetLang === 'KR' ? 'bg-red-700 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm') : 'text-slate-400 hover:text-white'}`}
              >
                <Search className="w-4 h-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
              <button
                onClick={() => setView('builder')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'builder' ? (targetLang === 'KR' ? 'bg-red-700 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm') : 'text-slate-400 hover:text-white'}`}
              >
                <PenTool className="w-4 h-4" />
                <span className="hidden sm:inline">Builder</span>
              </button>
              <button
                onClick={() => setView('notebook')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'notebook' ? (targetLang === 'KR' ? 'bg-red-700 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm') : 'text-slate-400 hover:text-white'}`}
              >
                <Library className="w-4 h-4" />
                <span className="hidden sm:inline">Notebook</span> 
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">{notebook.length}</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-4 md:p-8">
        
        {view === 'learning' && (
           <LearningSession 
             words={learningBatch}
             userLevel={userLevel}
             onComplete={handleLearningComplete}
             onExit={() => setView('notebook')}
           />
        )}
        
        {view === 'search' && (
          <div className="flex flex-col items-center">
            {/* Search Hero */}
            <div className={`w-full transition-all duration-500 ease-out ${searchResult || error ? 'py-4' : 'py-12 md:py-20'}`}>
              {!searchResult && !error && (
                <div className="text-center mb-10">
                  <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4 bg-gradient-to-br from-indigo-200 via-white to-slate-400 bg-clip-text text-transparent">
                    Expand your {targetLang === 'KR' ? 'Korean' : 'English'} lexicon
                  </h1>
                  <p className="text-slate-400 text-lg">Detailed definitions tailored to your level.</p>
                  
                  {/* Mobile Level Selector */}
                  <div className="sm:hidden mt-4 inline-flex items-center gap-2 bg-slate-900 rounded-lg p-1 border border-slate-800">
                    <GraduationCap className="w-4 h-4 text-slate-500 ml-2" />
                    <select
                      value={userLevel}
                      onChange={(e) => setUserLevel(e.target.value)}
                      className="appearance-none bg-transparent text-slate-300 text-sm font-medium py-1 pr-8 outline-none"
                    >
                      {getLevelOptions().map(opt => (
                        <option key={opt.value} value={opt.value} className="bg-slate-900">{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              
              <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto w-full z-10">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search for a ${targetLang === 'KR' ? 'Korean' : 'English'} word...`}
                  className="w-full h-14 pl-12 pr-4 bg-slate-900 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-lg placeholder-slate-500 shadow-xl transition-all"
                  autoFocus={!searchResult}
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-6 h-6" />
                {searchQuery && (
                  <button 
                    type="button" 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </form>

              {/* Featured Collections Section */}
              {!searchResult && !error && !isSearching && (
                <div className="mt-20 w-full animate-fade-in">
                  <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-2">
                    <h3 className="text-lg font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-500" />
                      Featured Collections
                    </h3>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {FEATURED_COLLECTIONS.map(collection => {
                      const isSaved = isCollectionImported(collection.id);
                      return (
                      <div 
                        key={collection.id}
                        onClick={() => handleOpenPreview(collection.id)}
                        className={`group relative overflow-hidden p-6 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 hover:border-slate-700 transition-all cursor-pointer`}
                      >
                         <div className={`absolute top-0 right-0 w-24 h-24 bg-${collection.color}-900/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`} />
                         
                         <div className="relative pointer-events-none">
                            <div className="flex items-start justify-between mb-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${collection.lang === 'KR' ? 'bg-red-900/20 text-red-300 border-red-900/30' : 'bg-blue-900/20 text-blue-300 border-blue-900/30'}`}>
                                    {collection.lang}
                                </span>
                                {isSaved && (
                                  <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-green-900/20 text-green-300 border border-green-900/30">
                                    <CheckCircle2 className="w-3 h-3" /> Saved
                                  </span>
                                )}
                            </div>
                            
                            <h4 className="text-xl font-serif font-bold text-slate-100 mb-2 leading-tight">
                                {collection.title}
                            </h4>
                            <p className="text-sm text-slate-400 mb-6 line-clamp-2">
                                {collection.topic}
                            </p>
                            
                            <div className="w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-bold bg-slate-800 text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                {isSaved ? (
                                  <>
                                    <Eye className="w-4 h-4" /> View Details
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-4 h-4" /> Preview
                                  </>
                                )}
                            </div>
                         </div>
                      </div>
                    )})}
                  </div>
                </div>
              )}
            </div>

            {/* Loading */}
            {isSearching && (
              <div className="mt-12 flex flex-col items-center animate-fade-in">
                <Loader2 className={`w-8 h-8 ${targetLang === 'KR' ? 'text-red-500' : 'text-indigo-500'} animate-spin mb-4`} />
                <p className="text-slate-400 font-medium">Consulting the library for {userLevel} level...</p>
              </div>
            )}

            {/* Error */}
            {error && !isSearching && (
               <div className="mt-8 p-6 rounded-xl bg-slate-900/50 border border-red-500/20 flex flex-col items-center text-center animate-slide-up max-w-md">
                 <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-3">
                   <AlertCircle className="w-6 h-6 text-red-400" />
                 </div>
                 <h3 className="text-lg font-medium text-white mb-1">No results found</h3>
                 <p className="text-slate-400">{error}</p>
               </div>
            )}

            {/* Result */}
            {searchResult && !isSearching && (
              <div className="w-full mt-4 animate-slide-up">
                <WordDisplay 
                  data={searchResult} 
                  showBilingual={showBilingual}
                  availableSets={wordSets}
                  onSave={saveWord}
                />
              </div>
            )}
          </div>
        )}

        {view === 'builder' && (
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10 mt-10">
              <h1 className="text-4xl font-serif font-bold mb-4 bg-gradient-to-br from-indigo-200 via-white to-slate-400 bg-clip-text text-transparent">
                {targetLang === 'KR' ? 'Korean' : 'English'} Sentence Builder
              </h1>
              <p className="text-slate-400">Enter keywords below to generate a natural sentence.</p>
              <div className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${targetLang === 'KR' ? 'bg-red-900/20 text-red-300 border-red-500/20' : 'bg-indigo-900/20 text-indigo-300 border-indigo-500/20'}`}>
                <GraduationCap className="w-3.5 h-3.5" />
                Target Level: <span className="font-bold">{userLevel}</span>
              </div>
            </div>

            <form onSubmit={handleBuildSentence} className="mb-8">
              <div className="relative">
                <input
                  type="text"
                  value={builderInput}
                  onChange={(e) => setBuilderInput(e.target.value)}
                  placeholder="e.g. happy, run, quickly"
                  className="w-full h-14 pl-6 pr-36 bg-slate-900 border border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-lg placeholder-slate-500 shadow-xl transition-all"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!builderInput.trim() || isBuilding}
                  className={`absolute right-2 top-2 bottom-2 ${targetLang === 'KR' ? 'bg-red-700 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-500'} disabled:bg-slate-700 disabled:text-slate-500 text-white px-4 rounded-lg font-medium transition-colors flex items-center gap-2`}
                >
                  {isBuilding ? <Loader2 className="w-4 h-4 animate-spin" /> : (generatedResult ? <RefreshCw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />)}
                  {generatedResult ? 'Regenerate' : 'Generate'}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2 ml-2">Separate keywords with commas.</p>
            </form>

            {builderError && (
              <div className="p-4 rounded-lg bg-red-950/30 border border-red-900/50 text-red-400 text-center mb-6">
                {builderError}
              </div>
            )}

            {generatedResult && (
              <div className="animate-slide-up w-full">
                <WordDisplay 
                  data={generatedResult} 
                  availableSets={wordSets}
                  onSave={saveWord}
                />
              </div>
            )}
          </div>
        )}

        {view === 'notebook' && (
          <div className="flex flex-col md:flex-row gap-8">
            
            {/* Sidebar / Set Manager */}
            <aside className="w-full md:w-64 shrink-0 space-y-6">
              
              {/* Total Stats Card */}
              <div className="flex items-center justify-between px-4 py-4 rounded-xl bg-gradient-to-br from-indigo-900/50 to-slate-900 border border-indigo-500/20 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/20 rounded-lg">
                    <Library className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Total</span>
                    <span className="text-sm font-medium text-slate-300">Collection</span>
                  </div>
                </div>
                <span className="text-2xl font-bold text-white">{notebook.length}</span>
              </div>

              <div className="flex items-center justify-between mt-6">
                <h3 className="font-bold text-slate-400 uppercase tracking-wider text-xs">Collections</h3>
                <button 
                  onClick={() => setIsCreatingSet(true)}
                  className="p-1 text-indigo-400 hover:bg-indigo-500/10 rounded transition-colors"
                  title="Create New Set"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {isCreatingSet && (
                <form onSubmit={handleCreateSet} className="animate-in slide-in-from-top-2">
                  <input 
                    autoFocus
                    type="text" 
                    value={newSetName}
                    onChange={(e) => setNewSetName(e.target.value)}
                    placeholder="Set Name..."
                    className="w-full bg-slate-900 border border-indigo-500 rounded px-3 py-2 text-sm text-white focus:outline-none mb-2"
                    onBlur={() => !newSetName && setIsCreatingSet(false)}
                  />
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setIsCreatingSet(false)} className="text-xs text-slate-500 hover:text-white">Cancel</button>
                    <button type="submit" className="text-xs bg-indigo-600 px-2 py-1 rounded hover:bg-indigo-500">Create</button>
                  </div>
                </form>
              )}

              <nav className="flex flex-col gap-1">
                <button 
                  onClick={() => setActiveSetId('uncategorized')}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSetId === 'uncategorized' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'}`}
                >
                  <div className="flex items-center gap-3">
                    <FolderOpen className="w-4 h-4" />
                    Uncategorized
                  </div>
                  <span className="text-xs opacity-50 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">{notebook.filter(w => !w.setId || !wordSets.find(s => s.id === w.setId)).length}</span>
                </button>
                
                {wordSets.map(set => (
                  <div key={set.id} className="group relative flex items-center">
                    <button 
                      onClick={() => setActiveSetId(set.id)}
                      className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSetId === set.id ? 'bg-indigo-900/40 text-indigo-200 border border-indigo-500/30' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'}`}
                    >
                      <div className="flex items-center gap-3">
                        <Folder className="w-4 h-4" />
                        <span className="truncate max-w-[120px]">{set.name}</span>
                      </div>
                      <span className="text-xs opacity-50 px-2">{notebook.filter(w => w.setId === set.id).length}</span>
                    </button>
                    <button 
                      onClick={() => handleDeleteSet(set.id)}
                      className="absolute right-1 p-1.5 opacity-0 group-hover:opacity-100 hover:bg-red-900/30 text-slate-500 hover:text-red-400 rounded transition-all"
                      title="Delete Set"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </nav>
            </aside>

            {/* Notebook Content List */}
            <div className="flex-1 min-h-[50vh]">
              <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                 <div>
                    <h2 className="text-2xl font-serif font-bold text-white capitalize">
                        {activeSetId === 'uncategorized' ? 'Uncategorized' : wordSets.find(s => s.id === activeSetId)?.name}
                    </h2>
                    <span className="text-slate-500 text-sm">{filteredNotebook.length} entries</span>
                 </div>
                 
                 {activeSetId !== 'uncategorized' && filteredNotebook.length > 0 && (
                    <button 
                      onClick={startLearning}
                      className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-full font-bold shadow-lg shadow-indigo-900/40 transition-all transform hover:scale-105"
                    >
                       <BrainCircuit className="w-5 h-5" />
                       Start Learning
                    </button>
                 )}
              </div>
              
              {filteredNotebook.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
                  <Library className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-lg font-medium">This collection is empty.</p>
                  <p className="text-sm opacity-60">Go to Search to add new words.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredNotebook.map(entry => (
                    <WordDisplay
                      key={entry.id}
                      data={entry}
                      isSavedMode={true}
                      showBilingual={showBilingual}
                      availableSets={wordSets}
                      onDelete={removeWord}
                      onMove={moveWord}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Preview Modal */}
      {previewCollectionId && activePreviewCollection && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
             
             {/* Modal Header */}
             <div className="p-6 border-b border-slate-800 bg-slate-950/50 rounded-t-2xl flex items-start justify-between">
                <div>
                   <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-2xl font-serif font-bold text-white">{activePreviewCollection.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${activePreviewCollection.lang === 'KR' ? 'bg-red-900/20 text-red-300 border-red-900/30' : 'bg-blue-900/20 text-blue-300 border-blue-900/30'}`}>
                         {activePreviewCollection.lang}
                      </span>
                   </div>
                   <p className="text-slate-400 text-sm">{activePreviewCollection.topic}</p>
                </div>
                <button 
                  onClick={() => setPreviewCollectionId(null)}
                  className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
             </div>

             {/* Modal Body */}
             <div className="flex-1 overflow-y-auto p-6 bg-slate-900 custom-scrollbar">
                {isLoadingPreview ? (
                   <div className="flex flex-col items-center justify-center py-20">
                      <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                      <p className="text-white font-medium text-lg">Curating vocabulary list...</p>
                      <p className="text-slate-500 text-sm mt-2">Consulting the library for {activePreviewCollection.level}</p>
                   </div>
                ) : (
                   <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-2">
                         <span>Word</span>
                         <span>Definition</span>
                      </div>
                      {previewCache[previewCollectionId] && previewCache[previewCollectionId].map((word, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:bg-slate-800 transition-colors">
                           <div className="flex items-center gap-3 w-full sm:w-1/3 mb-2 sm:mb-0">
                              <span className="text-slate-500 font-mono text-xs w-4">{idx + 1}.</span>
                              <div>
                                 <p className="font-bold text-white text-lg leading-none">{word.word}</p>
                                 <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 font-bold uppercase">{word.definitions[0].partOfSpeech}</span>
                                    {word.phonetic && <span className="text-xs text-indigo-400 font-mono">/{word.phonetic.replace(/\//g, '')}/</span>}
                                 </div>
                              </div>
                           </div>
                           <div className="w-full sm:w-2/3 pl-0 sm:pl-4 border-l-0 sm:border-l border-slate-700">
                              <p className="text-slate-300 text-sm">{word.definitions[0].definitionVn}</p>
                              {showBilingual && <p className="text-slate-500 text-xs italic mt-0.5">{word.definitions[0].definitionEn}</p>}
                           </div>
                        </div>
                      ))}
                   </div>
                )}
             </div>

             {/* Modal Footer */}
             <div className="p-6 border-t border-slate-800 bg-slate-950/50 rounded-b-2xl flex justify-end gap-3">
                <button 
                  onClick={() => setPreviewCollectionId(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                {isCollectionImported(activePreviewCollection.id) ? (
                   <button 
                    onClick={handleConfirmImport}
                    className="flex items-center gap-2 px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold shadow-lg transition-all"
                  >
                    <ArrowRight className="w-4 h-4" />
                    View in Notebook
                  </button>
                ) : (
                  <button 
                    onClick={handleConfirmImport}
                    disabled={isLoadingPreview || !previewCache[previewCollectionId]}
                    className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isLoadingPreview ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <DownloadCloud className="w-4 h-4" />
                        Add {previewCache[previewCollectionId]?.length || 0} Words to Notebook
                      </>
                    )}
                  </button>
                )}
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
