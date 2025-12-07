
import React, { useState, useEffect } from 'react';
import { WordEntry, WordSet, Language } from './types';
import { lookupWord, buildSentence, generateTopicVocabulary, analyzeSentenceStructure, SentenceStructure, extractContentWords, getBaseForm, selectContextualDefinition } from './services/geminiService';
import { WordDisplay } from './components/SlideRenderer';
import { LearningSession } from './components/LearningSession';
import { Search, Book, Library, Loader2, Sparkles, X, AlertCircle, Globe, Plus, Folder, FolderOpen, Trash2, PenTool, RefreshCw, GraduationCap, Languages, DownloadCloud, ChevronRight, Eye, CheckCircle2, ArrowRight, BrainCircuit, ArrowRightLeft, Volume2, FolderInput, Lightbulb, Check, BookmarkPlus, Clock, FileText, ChevronLeft } from 'lucide-react';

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

// Compact Word Item Component for Notebook List View
interface CompactWordItemProps {
  entry: WordEntry;
  showBilingual: boolean;
  availableSets: WordSet[];
  onDelete: (id: string) => void;
  onMove: (wordId: string, targetSetId?: string) => void;
}

const CompactWordItem: React.FC<CompactWordItemProps> = ({ entry, showBilingual, availableSets, onDelete, onMove }) => {
  const [isMoving, setIsMoving] = useState(false);
  const language = entry.language || 'EN';
  const currentSetName = availableSets.find(s => s.id === entry.setId)?.name || "Uncategorized";

  // Get the first definition
  const firstDef = entry.definitions[0];
  if (!firstDef) return null;

  return (
    <div className="group relative p-4 rounded-xl bg-slate-800/30 border border-slate-700/50 hover:bg-slate-800/50 hover:border-slate-600 transition-all">
      {/* Main Content */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Line 1: Word (Part of Speech) */}
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-bold text-white">
              {entry.word}
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300 font-bold uppercase shrink-0">
              {firstDef.partOfSpeech}
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold uppercase tracking-wider shrink-0 ${language === 'KR' ? 'bg-red-900/40 text-red-200 border-red-800' : 'bg-blue-900/40 text-blue-200 border-blue-800'}`}>
              {language}
            </span>
          </div>

          {/* Line 2: Definition (max 2 lines with ellipsis) */}
          <p className="text-slate-300 text-sm line-clamp-2">
            {firstDef.definitionVn}
          </p>
          {showBilingual && (
            <p className="text-slate-500 text-xs italic mt-1 line-clamp-1">
              {firstDef.definitionEn}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Move Action */}
          {availableSets.length > 0 && (
            <div className="relative">
              {isMoving ? (
                <div className="flex items-center bg-slate-900 border border-slate-600 rounded-lg overflow-hidden animate-in fade-in zoom-in duration-200">
                  <select
                    className="bg-transparent text-xs text-white p-2 pr-8 outline-none appearance-none cursor-pointer w-32"
                    value={entry.setId || ""}
                    onChange={(e) => {
                      onMove(entry.id, e.target.value || undefined);
                      setIsMoving(false);
                    }}
                    autoFocus
                    onBlur={() => setIsMoving(false)}
                  >
                    <option value="" className="bg-slate-800">Uncategorized</option>
                    {availableSets.map(s => (
                      <option key={s.id} value={s.id} className="bg-slate-800">{s.name}</option>
                    ))}
                  </select>
                  <FolderInput className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              ) : (
                <button
                  onClick={() => setIsMoving(true)}
                  className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-700 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  title="Move to Set"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Delete Action */}
          <button
            onClick={() => onDelete(entry.id)}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-950/30 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
            title="Remove from notebook"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [view, setView] = useState<'search' | 'notebook' | 'builder' | 'learning'>('search');
  const [searchMode, setSearchMode] = useState<'search' | 'extract'>('search');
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
  const [builderMode, setBuilderMode] = useState<'build' | 'analyze'>('build');
  const [builderInput, setBuilderInput] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<WordEntry | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);

  // Sentence Analyzer State
  const [paragraphInput, setParagraphInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzedStructures, setAnalyzedStructures] = useState<SentenceStructure[] | null>(null);
  const [analyzerError, setAnalyzerError] = useState<string | null>(null);
  const [structureSetId, setStructureSetId] = useState<string>("");
  const [savedStructures, setSavedStructures] = useState<Set<string>>(new Set());

  // Query History State
  interface QueryHistory {
    input: string;
    result: WordEntry | SentenceStructure[];
    timestamp: number;
    language: Language;
  }

  const [buildHistory, setBuildHistory] = useState<QueryHistory[]>(() => {
    const saved = localStorage.getItem('lexivault_build_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [analyzeHistory, setAnalyzeHistory] = useState<QueryHistory[]>(() => {
    const saved = localStorage.getItem('lexivault_analyze_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Dropdown visibility state
  const [showBuildDropdown, setShowBuildDropdown] = useState(false);
  const [showAnalyzeDropdown, setShowAnalyzeDropdown] = useState(false);

  // Persist history to localStorage
  useEffect(() => {
    localStorage.setItem('lexivault_build_history', JSON.stringify(buildHistory));
  }, [buildHistory]);

  useEffect(() => {
    localStorage.setItem('lexivault_analyze_history', JSON.stringify(analyzeHistory));
  }, [analyzeHistory]);

  // Reset page state when switching between views
  useEffect(() => {
    // Reset dictionary search state
    if (view !== 'search') {
      setSearchMode('search');
      setSearchQuery('');
      setSearchResult(null);
      setError(null);
      // Reset wizard state
      setWizardText('');
      setExtractedWords([]);
      setWordDefinitions(new Map());
      setSelectedWords(new Map());
      setWizardTargetSetId('');
      setIsExtracting(false);
      setExtractionError(null);
    }

    // Reset builder/analyzer state
    if (view !== 'builder') {
      setBuilderMode('build');
      setBuilderInput('');
      setGeneratedResult(null);
      setBuilderError(null);
      setParagraphInput('');
      setAnalyzedStructures(null);
      setAnalyzerError(null);
      setSavedStructures(new Set());
      setShowBuildDropdown(false);
      setShowAnalyzeDropdown(false);
    }

    // Reset learning mode state
    if (view !== 'learning') {
      setLearningBatch([]);
    }
  }, [view]);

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
  const [activeSetId, setActiveSetId] = useState<string>('');
  const [isCreatingSet, setIsCreatingSet] = useState(false);
  const [newSetName, setNewSetName] = useState('');
  
  // Preview State
  const [previewCollectionId, setPreviewCollectionId] = useState<string | null>(null);
  const [previewCache, setPreviewCache] = useState<Record<string, WordEntry[]>>({});
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Learning Mode State
  const [learningBatch, setLearningBatch] = useState<WordEntry[]>([]);

  // Text Extraction State
  const [wizardText, setWizardText] = useState('');
  const [extractedWords, setExtractedWords] = useState<string[]>([]);
  const [wordDefinitions, setWordDefinitions] = useState<Map<string, WordEntry | null>>(new Map());
  const [selectedWords, setSelectedWords] = useState<Map<string, string>>(new Map()); // word -> selected definition ID
  const [wizardTargetSetId, setWizardTargetSetId] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [showExtractSaveDropdown, setShowExtractSaveDropdown] = useState(false);
  const [isCreatingSetInExtract, setIsCreatingSetInExtract] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem('lexivault_notebook', JSON.stringify(notebook));
  }, [notebook]);

  useEffect(() => {
    localStorage.setItem('lexivault_sets', JSON.stringify(wordSets));
  }, [wordSets]);

  // Auto-select first word set when entering Notebook view
  useEffect(() => {
    if (view === 'notebook' && !activeSetId && wordSets.length > 0) {
      setActiveSetId(wordSets[0].id);
    }
  }, [view, wordSets]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close extract save dropdown when clicking outside
  useEffect(() => {
    if (!showExtractSaveDropdown) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.extract-save-dropdown-container')) {
        setShowExtractSaveDropdown(false);
        setIsCreatingSetInExtract(false);
        setNewSetName('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExtractSaveDropdown]);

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

      // Add to history (keep only last 3 per language, update if same input exists)
      const newHistory: QueryHistory = {
        input: builderInput,
        result: sentenceEntry,
        timestamp: Date.now(),
        language: targetLang
      };
      setBuildHistory(prev => {
        // Filter history by language
        const sameLangHistory = prev.filter(h => h.language === targetLang);
        const otherLangHistory = prev.filter(h => h.language !== targetLang);

        // Check if this input already exists in same language history
        const existingIndex = sameLangHistory.findIndex(
          h => h.input.trim().toLowerCase() === builderInput.trim().toLowerCase()
        );

        if (existingIndex !== -1) {
          // Update existing entry and move to top
          const updated = [...sameLangHistory];
          updated.splice(existingIndex, 1);
          return [newHistory, ...updated, ...otherLangHistory];
        } else {
          // Add new entry, keep only 3 per language
          return [...[newHistory, ...sameLangHistory].slice(0, 3), ...otherLangHistory];
        }
      });
    } catch (err: any) {
      console.error(err);

      // Provide more specific error messages
      let errorMessage = "Failed to generate sentence. Please try again.";

      if (err?.error?.code === 503 || err?.error?.status === 'UNAVAILABLE') {
        errorMessage = "The AI service is experiencing high demand. All available models were tried with multiple retries. Please wait 1-2 minutes and try again.";
      } else if (err?.error?.code === 429 || err?.error?.status === 'RESOURCE_EXHAUSTED') {
        errorMessage = "Rate limit reached. Please wait 1-2 minutes before trying again.";
      } else if (err?.message?.includes("API Key")) {
        errorMessage = "API key is missing or invalid. Please check your configuration.";
      }

      setBuilderError(errorMessage);
    } finally {
      setIsBuilding(false);
    }
  };

  const handleAnalyzeParagraph = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!paragraphInput.trim()) return;

    setIsAnalyzing(true);
    setAnalyzedStructures(null);
    setAnalyzerError(null);
    setSavedStructures(new Set());

    try {
      const structures = await analyzeSentenceStructure(paragraphInput, targetLang);
      setAnalyzedStructures(structures);

      // Add to history (keep only last 3 per language, update if same input exists)
      const newHistory: QueryHistory = {
        input: paragraphInput,
        result: structures,
        timestamp: Date.now(),
        language: targetLang
      };
      setAnalyzeHistory(prev => {
        // Filter history by language
        const sameLangHistory = prev.filter(h => h.language === targetLang);
        const otherLangHistory = prev.filter(h => h.language !== targetLang);

        // Check if this input already exists in same language history
        const existingIndex = sameLangHistory.findIndex(
          h => h.input.trim().toLowerCase() === paragraphInput.trim().toLowerCase()
        );

        if (existingIndex !== -1) {
          // Update existing entry and move to top
          const updated = [...sameLangHistory];
          updated.splice(existingIndex, 1);
          return [newHistory, ...updated, ...otherLangHistory];
        } else {
          // Add new entry, keep only 3 per language
          return [...[newHistory, ...sameLangHistory].slice(0, 3), ...otherLangHistory];
        }
      });
    } catch (err: any) {
      console.error(err);

      let errorMessage = "Failed to analyze paragraph. Please try again.";

      if (err?.error?.code === 503 || err?.error?.status === 'UNAVAILABLE') {
        errorMessage = "The AI service is experiencing high demand. All models were tried with retries. Please wait 1-2 minutes and try again.";
      } else if (err?.error?.code === 429 || err?.error?.status === 'RESOURCE_EXHAUSTED') {
        errorMessage = "Rate limit reached. Please wait 1-2 minutes before trying again.";
      }

      setAnalyzerError(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveStructure = (structure: SentenceStructure) => {
    const structureEntry: WordEntry = {
      id: Math.random().toString(36).substring(2, 9),
      word: structure.pattern,
      phonetic: '',
      definitions: [{
        id: Math.random().toString(36).substring(2, 9),
        partOfSpeech: 'Structure',
        definitionVn: structure.explanation,
        definitionEn: structure.explanation,
        example: structure.example
      }],
      fixedPhrases: [],
      wordFamily: [],
      type: 'structure',
      language: targetLang,
      addedAt: Date.now()
    };

    saveWord(structureEntry, structureSetId || undefined);
    setSavedStructures(prev => new Set(prev).add(structure.pattern));
  };

  const loadFromBuildHistory = (history: QueryHistory) => {
    setBuilderInput(history.input);
    setGeneratedResult(history.result as WordEntry);
    setBuilderError(null);
    setShowBuildDropdown(false);
  };

  const loadFromAnalyzeHistory = (history: QueryHistory) => {
    setParagraphInput(history.input);
    setAnalyzedStructures(history.result as SentenceStructure[]);
    setAnalyzerError(null);
    setSavedStructures(new Set());
    setShowAnalyzeDropdown(false);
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

  // Text Extraction Handlers
  const handleExtractWords = async () => {
    if (!wizardText.trim()) return;

    setIsExtracting(true);
    setExtractionError(null);

    try {
      const words = await extractContentWords(wizardText, targetLang);
      setExtractedWords(words);

      // Fetch definitions for all words
      const definitions = new Map<string, WordEntry | null>();
      const autoSelections = new Map<string, string>(); // word -> best definition ID

      for (const word of words) {
        try {
          let result: WordEntry | null = null;
          let displayWord = word;

          // Get base form and check if it's irregular plural
          const { baseForm, isIrregularPlural } = await getBaseForm(word, targetLang);
          const isInflected = baseForm !== word;

          if (isInflected) {
            console.log(`Word "${word}" has base form "${baseForm}", irregular plural: ${isIrregularPlural}`);

            // For irregular plurals, try to look up the plural form directly first
            if (isIrregularPlural) {
              console.log(`Trying to look up irregular plural "${word}" directly...`);
              result = await lookupWord(word, userLevel, targetLang);

              if (result) {
                // Found the plural form directly
                displayWord = word;
                console.log(`✓ Found irregular plural "${word}" with its own definition`);
              } else {
                // Plural form not found, fall back to base form
                console.log(`Irregular plural "${word}" not found, trying base form "${baseForm}"`);
                result = await lookupWord(baseForm, userLevel, targetLang);
                if (result) {
                  displayWord = word;
                  result.word = displayWord;
                  console.log(`⚠ Using base form definition for irregular plural "${word}"`);
                }
              }
            } else {
              // Not an irregular plural, try looking up base form first
              result = await lookupWord(baseForm, userLevel, targetLang);

              if (result) {
                // Check part of speech
                const firstDef = result.definitions[0];
                const pos = firstDef?.partOfSpeech.toLowerCase() || '';
                const isVerb = pos.includes('verb') || pos === 'v';
                const isNoun = pos.includes('noun') || pos === 'n';

                if (isVerb) {
                  // For verbs, always use base form
                  displayWord = baseForm;
                  console.log(`✓ Using base form "${baseForm}" for verb`);
                } else if (isNoun) {
                  // For regular plural nouns (just -s/-es), use singular
                  displayWord = baseForm;
                  console.log(`✓ Using singular form "${baseForm}" for regular plural noun`);
                } else {
                  // For adjectives/adverbs, try to get exact form
                  console.log(`Part of speech is "${pos}", trying exact form for "${word}"`);
                  const exactResult = await lookupWord(word, userLevel, targetLang);
                  if (exactResult) {
                    result = exactResult;
                    displayWord = word;
                    console.log(`✓ Using exact form "${word}" for ${pos}`);
                  } else {
                    // Exact form not found, use base form but keep original word
                    displayWord = word;
                    console.log(`⚠ Exact form not found, using base form definition with original word "${word}"`);
                  }
                }

                result.word = displayWord;
              } else {
                // Base form not found, try exact form
                console.log(`Base form "${baseForm}" not found, trying exact form "${word}"`);
                result = await lookupWord(word, userLevel, targetLang);
                if (result) {
                  console.log(`✓ Found exact form "${word}"`);
                }
              }
            }
          } else {
            // Word is already in base form, just look it up
            result = await lookupWord(word, userLevel, targetLang);
            if (result) {
              console.log(`✓ Found word "${word}" (already base form)`);
            }
          }

          definitions.set(word, result);

          // Auto-select the contextually relevant definition
          if (result && result.definitions.length > 0) {
            try {
              const bestDefId = await selectContextualDefinition(
                word,
                wizardText,
                result.definitions,
                targetLang
              );
              if (bestDefId) {
                autoSelections.set(word, bestDefId);
                console.log(`✓ Auto-selected definition for "${word}"`);
              }
            } catch (err) {
              console.error(`Failed to auto-select definition for "${word}":`, err);
              // Fallback to first definition
              autoSelections.set(word, result.definitions[0].id);
            }
          }
        } catch (err) {
          console.error(`Failed to lookup word "${word}":`, err);
          definitions.set(word, null);
        }
      }

      setWordDefinitions(definitions);
      setSelectedWords(autoSelections); // Auto-select contextually relevant definitions
    } catch (err: any) {
      console.error(err);
      let errorMessage = "Failed to extract words. Please try again.";
      if (err?.error?.code === 503 || err?.error?.status === 'UNAVAILABLE') {
        errorMessage = "The AI service is experiencing high demand. Please wait 1-2 minutes and try again.";
      }
      setExtractionError(errorMessage);
    } finally {
      setIsExtracting(false);
    }
  };

  const toggleWordSelection = (word: string, definitionId: string) => {
    const newSelected = new Map(selectedWords);
    if (newSelected.get(word) === definitionId) {
      newSelected.delete(word);
    } else {
      newSelected.set(word, definitionId);
    }
    setSelectedWords(newSelected);
  };

  const handleSaveExtractedWords = (targetSetId?: string) => {
    const setId = targetSetId || wizardTargetSetId;
    const wordsToSave: WordEntry[] = [];

    selectedWords.forEach((defId, word) => {
      const wordEntry = wordDefinitions.get(word);
      if (wordEntry) {
        const selectedDef = wordEntry.definitions.find(d => d.id === defId);
        if (selectedDef) {
          const entry: WordEntry = {
            ...wordEntry,
            definitions: [selectedDef],
            addedAt: Date.now(),
            setId: setId
          };
          wordsToSave.push(entry);
        }
      }
    });

    // Add all words to notebook
    setNotebook(prev => [...wordsToSave, ...prev]);

    // Reset wizard state and switch to notebook view
    setExtractedWords([]);
    setWordDefinitions(new Map());
    setSelectedWords(new Map());
    setWizardText('');
    setActiveSetId(setId);
    setView('notebook');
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

  const createWordSet = (name: string): string => {
    const newSet: WordSet = {
      id: Math.random().toString(36).substring(2, 9),
      name: name,
      createdAt: Date.now()
    };

    setWordSets(prev => [...prev, newSet]);
    return newSet.id;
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

  const filteredNotebook = activeSetId ? notebook.filter(word => word.setId === activeSetId) : [];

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
            {/* Mode Toggle */}
            <div className="w-full max-w-2xl mx-auto mb-8">
              <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700">
                <button
                  onClick={() => {
                    setSearchMode('search');
                    setSearchResult(null);
                    setError(null);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all ${
                    searchMode === 'search'
                      ? 'bg-indigo-600 text-white shadow-lg'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Search className="w-4 h-4" />
                  Search Word
                </button>
                <button
                  onClick={() => {
                    setSearchMode('extract');
                    setSearchResult(null);
                    setError(null);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all ${
                    searchMode === 'extract'
                      ? 'bg-indigo-600 text-white shadow-lg'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Extract from Text
                </button>
              </div>
            </div>

            {/* Search Mode */}
            {searchMode === 'search' && (
              <>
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
                  onCreateSet={createWordSet}
                />
              </div>
            )}
              </>
            )}

            {/* Extract Mode */}
            {searchMode === 'extract' && (
              <div className="w-full max-w-7xl mx-auto">
                <div className="text-center mb-8">
                  <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4 bg-gradient-to-br from-indigo-200 via-white to-slate-400 bg-clip-text text-transparent">
                    Extract Vocabulary from Text
                  </h1>
                  <p className="text-slate-400 text-lg">Paste any text and we'll extract useful vocabulary words for you.</p>
                </div>

                {/* Side-by-side Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Text Input */}
                  <div className="space-y-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                      <label className="block text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Your Text
                      </label>
                      <textarea
                        value={wizardText}
                        onChange={(e) => setWizardText(e.target.value)}
                        placeholder="Paste a paragraph, article, or any text here..."
                        className="w-full h-96 p-4 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-slate-200 placeholder-slate-500 resize-none"
                      />
                    </div>

                    {extractionError && (
                      <div className="flex items-start gap-2 p-4 bg-red-900/20 border border-red-800 rounded-lg">
                        <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-red-300 text-sm">{extractionError}</p>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        onClick={handleExtractWords}
                        disabled={!wizardText.trim() || isExtracting}
                        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        {isExtracting ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Extracting...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-5 h-5" />
                            Extract Words
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Right: Extracted Words */}
                  <div className="space-y-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
                      <label className="block text-sm font-medium text-slate-300 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Extracted Words
                        {extractedWords.length > 0 && (
                          <span className="ml-auto text-indigo-400 font-bold">{extractedWords.length} found</span>
                        )}
                      </label>
                    </div>

                    {!extractedWords.length ? (
                      <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-6 h-96 flex items-center justify-center">
                        <div className="text-center text-slate-500">
                          <Lightbulb className="w-12 h-12 mx-auto mb-3 opacity-50" />
                          <p className="text-sm">Extracted words will appear here</p>
                        </div>
                      </div>
                    ) : (
                  <div className="space-y-4">
                    {isExtracting ? (
                      <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                        <p className="text-white font-medium text-lg">Fetching definitions...</p>
                        <p className="text-slate-500 text-sm mt-2">This may take a moment</p>
                      </div>
                    ) : (
                      <>
                        <div className="max-h-[600px] overflow-y-auto space-y-4 pr-2">
                          {extractedWords.map((word, idx) => {
                            const wordEntry = wordDefinitions.get(word);
                            const selectedDefId = selectedWords.get(word);

                            return (
                              <div key={word} className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                                <div className="flex items-center gap-3 mb-3">
                                  <span className="text-slate-500 font-mono text-xs w-6">{idx + 1}.</span>
                                  <div className="flex-1">
                                    <p className="font-bold text-white text-xl">{wordEntry?.word || word}</p>
                                    {wordEntry?.phonetic && (
                                      <span className="text-sm text-indigo-400 font-mono">
                                        /{wordEntry.phonetic.replace(/\//g, '')}/
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {!wordEntry ? (
                                  <p className="text-slate-500 text-sm ml-9">No definition found</p>
                                ) : (
                                  <div className="ml-9 space-y-2">
                                    {wordEntry.definitions.map((def) => (
                                      <button
                                        key={def.id}
                                        onClick={() => toggleWordSelection(word, def.id)}
                                        className={`w-full text-left p-3 rounded-lg border transition-all ${
                                          selectedDefId === def.id
                                            ? 'bg-indigo-600/20 border-indigo-500 ring-2 ring-indigo-500/50'
                                            : 'bg-slate-900/50 border-slate-700 hover:border-indigo-600/50 hover:bg-slate-800/50'
                                        }`}
                                      >
                                        <div className="flex items-start gap-2">
                                          <div className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                            selectedDefId === def.id
                                              ? 'bg-indigo-600 border-indigo-500'
                                              : 'border-slate-600'
                                          }`}>
                                            {selectedDefId === def.id && <Check className="w-3 h-3 text-white" />}
                                          </div>
                                          <div className="flex-1">
                                            <span className="inline-block px-2 py-0.5 rounded text-xs font-bold uppercase bg-slate-700 text-slate-300 mb-1">
                                              {def.partOfSpeech}
                                            </span>
                                            <p className="text-slate-300 text-sm mb-1">{def.definitionVn}</p>
                                            {showBilingual && (
                                              <p className="text-slate-500 text-xs italic mb-1">{def.definitionEn}</p>
                                            )}
                                            {def.example && (
                                              <p className="text-slate-400 text-xs italic mt-2">
                                                "{def.example}"
                                              </p>
                                            )}
                                          </div>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex gap-3 justify-between items-center bg-slate-800/80 backdrop-blur-sm border border-slate-700 rounded-xl p-4 shadow-lg mt-4">
                          <button
                            onClick={() => {
                              setExtractedWords([]);
                              setWordDefinitions(new Map());
                              setSelectedWords(new Map());
                              setWizardText('');
                            }}
                            className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
                          >
                            Start Over
                          </button>

                          <div className="relative extract-save-dropdown-container">
                            <button
                              onClick={() => setShowExtractSaveDropdown(!showExtractSaveDropdown)}
                              disabled={selectedWords.size === 0}
                              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                              Add {selectedWords.size} Word{selectedWords.size !== 1 ? 's' : ''} to Notebook
                            </button>

                            {/* Word Set Selection Dropdown */}
                            {showExtractSaveDropdown && (
                              <div
                                className="absolute right-0 bottom-full mb-2 w-64 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 animate-in slide-in-from-bottom-2"
                                onMouseDown={(e) => e.preventDefault()}
                              >
                                {/* Existing Word Sets */}
                                {wordSets.length > 0 && (
                                  <div className="max-h-48 overflow-y-auto">
                                    {wordSets.map(set => (
                                      <button
                                        key={set.id}
                                        onClick={() => {
                                          handleSaveExtractedWords(set.id);
                                          setShowExtractSaveDropdown(false);
                                        }}
                                        className="w-full text-left px-4 py-2.5 hover:bg-slate-700 text-white text-sm transition-colors flex items-center gap-2"
                                      >
                                        <FolderInput className="w-4 h-4 text-slate-400" />
                                        {set.name}
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {/* Divider */}
                                {wordSets.length > 0 && (
                                  <div className="border-t border-slate-700"></div>
                                )}

                                {/* Create New Set Option */}
                                {!isCreatingSetInExtract ? (
                                  <button
                                    onClick={() => setIsCreatingSetInExtract(true)}
                                    className="w-full text-left px-4 py-2.5 hover:bg-slate-700 text-indigo-300 text-sm font-medium transition-colors flex items-center gap-2"
                                  >
                                    <Plus className="w-4 h-4" />
                                    Create new word set
                                  </button>
                                ) : (
                                  <div className="p-3 bg-slate-900">
                                    <input
                                      autoFocus
                                      type="text"
                                      value={newSetName}
                                      onChange={(e) => setNewSetName(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && newSetName.trim()) {
                                          const newSetId = createWordSet(newSetName.trim());
                                          setNewSetName('');
                                          handleSaveExtractedWords(newSetId);
                                          setShowExtractSaveDropdown(false);
                                          setIsCreatingSetInExtract(false);
                                        } else if (e.key === 'Escape') {
                                          setIsCreatingSetInExtract(false);
                                          setNewSetName('');
                                          setShowExtractSaveDropdown(false);
                                        }
                                      }}
                                      placeholder="Word set name..."
                                      className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 mb-2"
                                    />
                                    <div className="flex gap-2 justify-end">
                                      <button
                                        onClick={() => {
                                          setIsCreatingSetInExtract(false);
                                          setNewSetName('');
                                        }}
                                        className="px-3 py-1 text-xs text-slate-400 hover:text-white rounded transition-colors"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        onClick={() => {
                                          if (newSetName.trim()) {
                                            const newSetId = createWordSet(newSetName.trim());
                                            setNewSetName('');
                                            handleSaveExtractedWords(newSetId);
                                            setShowExtractSaveDropdown(false);
                                            setIsCreatingSetInExtract(false);
                                          }
                                        }}
                                        disabled={!newSetName.trim()}
                                        className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                      >
                                        Create & Save
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'builder' && (
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10 mt-10">
              <h1 className="text-4xl font-serif font-bold mb-4 bg-gradient-to-br from-indigo-200 via-white to-slate-400 bg-clip-text text-transparent">
                {targetLang === 'KR' ? 'Korean' : 'English'} Sentence Studio
              </h1>
              <p className="text-slate-400 mb-4">Build sentences from keywords or analyze paragraphs for useful structures.</p>

              {/* Mode Toggle */}
              <div className="flex items-center justify-center gap-2 mb-4">
                <button
                  onClick={() => {
                    setBuilderMode('build');
                    setGeneratedResult(null);
                    setBuilderError(null);
                    setShowAnalyzeDropdown(false);
                  }}
                  className={`px-6 py-2 rounded-lg font-medium transition-all ${
                    builderMode === 'build'
                      ? targetLang === 'KR'
                        ? 'bg-red-600 text-white shadow-lg'
                        : 'bg-indigo-600 text-white shadow-lg'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Build
                  </div>
                </button>
                <button
                  onClick={() => {
                    setBuilderMode('analyze');
                    setAnalyzedStructures(null);
                    setAnalyzerError(null);
                    setShowBuildDropdown(false);
                  }}
                  className={`px-6 py-2 rounded-lg font-medium transition-all ${
                    builderMode === 'analyze'
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    Analyze
                  </div>
                </button>
              </div>

              <div className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${targetLang === 'KR' ? 'bg-red-900/20 text-red-300 border-red-500/20' : 'bg-indigo-900/20 text-indigo-300 border-indigo-500/20'}`}>
                <GraduationCap className="w-3.5 h-3.5" />
                Target Level: <span className="font-bold">{userLevel}</span>
              </div>
            </div>

            {/* Builder Mode */}
            {builderMode === 'build' && (
              <>
                <form onSubmit={handleBuildSentence} className="mb-8">
                  <div className="relative">
                    <textarea
                      value={builderInput}
                      onChange={(e) => setBuilderInput(e.target.value)}
                      onFocus={() => setShowBuildDropdown(true)}
                      onBlur={() => setTimeout(() => setShowBuildDropdown(false), 200)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          handleBuildSentence(e);
                        }
                      }}
                      placeholder="e.g. happy, run, quickly"
                      className="w-full min-h-[80px] max-h-[200px] p-4 pb-14 bg-slate-900 border border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-lg placeholder-slate-500 shadow-xl transition-all resize-y"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!builderInput.trim() || isBuilding}
                      className={`absolute right-2 bottom-2 ${targetLang === 'KR' ? 'bg-red-700 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-500'} disabled:bg-slate-700 disabled:text-slate-500 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2`}
                    >
                      {isBuilding ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4" />
                          Generate
                        </>
                      )}
                    </button>

                    {/* Recent Queries Dropdown */}
                    {showBuildDropdown && !builderInput.trim() && buildHistory.filter(h => h.language === targetLang).length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 transition-all duration-200 ease-out">
                        <div className="p-2">
                          <div className="flex items-center gap-2 px-3 py-2 mb-1">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Recent</p>
                          </div>
                          {buildHistory.filter(h => h.language === targetLang).map((history, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => loadFromBuildHistory(history)}
                              className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-700 transition-colors group flex items-center gap-3"
                            >
                              <Sparkles className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 shrink-0" />
                              <p className="text-sm text-slate-300 group-hover:text-white truncate flex-1">
                                {history.input}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-2 ml-2">Separate keywords with commas. Press Ctrl+Enter or Cmd+Enter to generate.</p>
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
                      onCreateSet={createWordSet}
                    />
                  </div>
                )}
              </>
            )}

            {/* Analyzer Mode */}
            {builderMode === 'analyze' && (
              <>
                <form onSubmit={handleAnalyzeParagraph} className="mb-8">
                  <div className="relative">
                    <textarea
                      value={paragraphInput}
                      onChange={(e) => setParagraphInput(e.target.value)}
                      onFocus={() => setShowAnalyzeDropdown(true)}
                      onBlur={() => setTimeout(() => setShowAnalyzeDropdown(false), 200)}
                      placeholder="Paste a paragraph or sentence to analyze its grammatical structures and collocations..."
                      className="w-full min-h-[150px] p-6 bg-slate-900 border border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-lg placeholder-slate-500 shadow-xl transition-all resize-y"
                      autoFocus
                    />

                    {/* Recent Analyses Dropdown */}
                    {showAnalyzeDropdown && !paragraphInput.trim() && analyzeHistory.filter(h => h.language === targetLang).length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 transition-all duration-200 ease-out">
                        <div className="p-2">
                          <div className="flex items-center gap-2 px-3 py-2 mb-1">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Recent</p>
                          </div>
                          {analyzeHistory.filter(h => h.language === targetLang).map((history, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => loadFromAnalyzeHistory(history)}
                              className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-700 transition-colors group flex items-center gap-3"
                            >
                              <Lightbulb className="w-4 h-4 text-slate-500 group-hover:text-purple-400 shrink-0" />
                              <p className="text-sm text-slate-300 group-hover:text-white truncate flex-1">
                                {history.input}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-slate-500 ml-2">Enter any text to discover useful language patterns and structures.</p>
                    <button
                      type="submit"
                      disabled={!paragraphInput.trim() || isAnalyzing}
                      className="bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                    >
                      {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
                      {isAnalyzing ? 'Analyzing...' : 'Analyze'}
                    </button>
                  </div>
                </form>

                {analyzerError && (
                  <div className="p-4 rounded-lg bg-red-950/30 border border-red-900/50 text-red-400 text-center mb-6">
                    {analyzerError}
                  </div>
                )}

                {analyzedStructures && analyzedStructures.length > 0 && (
                  <div className="animate-slide-up w-full bg-slate-800 rounded-2xl shadow-xl border border-slate-700 overflow-hidden">
                    <div className="p-8 space-y-6">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" /> Discovered Structures
                        </h3>
                        {wordSets.length > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">Save to:</span>
                            <select
                              value={structureSetId}
                              onChange={(e) => setStructureSetId(e.target.value)}
                              className="text-xs bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-300 outline-none cursor-pointer hover:border-purple-500"
                            >
                              <option value="">General</option>
                              {wordSets.map(set => (
                                <option key={set.id} value={set.id}>{set.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        {analyzedStructures.map((structure, idx) => {
                          const isSaved = savedStructures.has(structure.pattern);
                          return (
                            <div
                              key={idx}
                              className="p-6 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:border-purple-700/50 transition-colors"
                            >
                              <div className="flex items-start gap-3">
                                <span className="text-slate-500 font-mono text-sm font-bold opacity-50 shrink-0 mt-0.5">
                                  0{idx + 1}
                                </span>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="px-3 py-1 rounded-full bg-purple-600/20 border border-purple-500/30 text-purple-300 text-sm font-bold font-mono">
                                      {structure.pattern}
                                    </span>
                                  </div>
                                  <p className="text-slate-300 text-sm leading-relaxed mb-3">
                                    {structure.explanation}
                                  </p>
                                  <div className="pl-4 border-l-2 border-purple-700/50">
                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">
                                      Example
                                    </p>
                                    <p className="text-slate-400 italic text-sm">
                                      "{structure.example}"
                                    </p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleSaveStructure(structure)}
                                  disabled={isSaved}
                                  className={`shrink-0 p-2 rounded-lg transition-colors ${
                                    isSaved
                                      ? 'bg-green-900/30 text-green-400 cursor-default'
                                      : 'bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 hover:text-purple-200'
                                  }`}
                                  title={isSaved ? 'Saved to notebook' : 'Save to notebook'}
                                >
                                  {isSaved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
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
                        {wordSets.find(s => s.id === activeSetId)?.name || 'Select a Word Set'}
                    </h2>
                    <span className="text-slate-500 text-sm">{filteredNotebook.length} entries</span>
                 </div>

                 {filteredNotebook.length > 0 && (
                    <button
                      onClick={startLearning}
                      className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-full font-bold shadow-lg shadow-indigo-900/40 transition-all transform hover:scale-105"
                    >
                       <BrainCircuit className="w-5 h-5" />
                       Start Learning
                    </button>
                 )}
              </div>
              
              {wordSets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
                  <Library className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-lg font-medium">No word sets yet.</p>
                  <p className="text-sm opacity-60">Create a word set to start organizing your vocabulary.</p>
                </div>
              ) : filteredNotebook.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
                  <Library className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-lg font-medium">This collection is empty.</p>
                  <p className="text-sm opacity-60">Go to Search to add new words.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredNotebook.map(entry => (
                    <CompactWordItem
                      key={entry.id}
                      entry={entry}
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
