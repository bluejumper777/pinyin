/* 熊猫老师 · 拼音课程数据 (PINYIN-DATA agent). 统编版一年级上册顺序, 14 课.
 *
 * App.data.pinyin = { lessons: [ lesson, ... ] }
 *
 * lesson = {
 *   id: 'p1'..'p14',
 *   title: 'a o e',            display: the lesson's letters separated by spaces
 *   name: '单韵母',             display: short category name (pure Chinese, may be spoken)
 *   intro: [seq],              spoken on the lesson overview
 *   steps: ['learn','listen','tones','write','game']   (p1-p2)
 *          ['learn','listen','spell','write','game']   (p3-p14)
 *   cards: [card, ...],        learn-step cards in teaching order
 *   letters: [id, ...],        ids of the NEW letter/whole cards of this lesson (learned items, store id 'py:<id>')
 *   listen: [id, ...],         quiz targets for 听一听 (this lesson's letters; from p9 also its whole syllables).
 *                              Distractors come from earlier lessons (chosen by the screen).
 *   tones: [{answer, sound, options}],              only when steps include 'tones' (8 items, options = 4 tones)
 *   spellDemo: [{parts, partSounds, result, sound, word, emoji}],   p3+ (4 items; parts are letters already learned)
 *                              word = one character, spoken ALONE by TTS: never a polyphonic one (色 车 发 ...);
 *                              emoji optional as for cards
 *   spellQuiz: [{answer, sound, options}]           p3+ (8 items, 3 options; the answer's position varies)
 * }
 *
 * card (type 'letter') = {
 *   type: 'letter', id, text, kind: 'initial' | 'final' | 'whole',
 *   sound: '@bo1',             呼读音. Whole syllables: 1st tone, except ci=@ci2 and ri=@ri4 (same as c and r)
 *   emoji, picture,            picture = short caption under the emoji (pure Chinese). emoji is left out when no
 *                              emoji clearly shows the picture word (the screen then shows the caption only)
 *   rhyme,                     display only (Latin letters allowed)
 *   say: [seq],                spoken intro of the card
 *   tones, toneSounds,         optional: 4 tone-marked forms + their '@' recordings (finals, whole syllables)
 *   write                      optional: text for the letter writer (letters only; omitted for whole syllables)
 * }
 * card (type 'tip') = { type: 'tip', id, title, text, show?, showSounds?, say: [seq] }
 *   show/showSounds: optional visual example, same length, showSounds[i] is the sound of show[i].
 *   The tip's `say` already contains the example sounds, so showSounds are meant for tap-to-hear.
 *
 * seq items: '@id' = human syllable web/audio/syl/<id>.mp3 (tone digit 1-4, ü written v only after n/l);
 *            any other string = TTS text, which must be pure Chinese (NO Latin letters, DEV-CONTRACT rule 6).
 * Display pinyin uses precomposed tone marks (ā á ǎ à ō ó ǒ ò ē é ě è ī í ǐ ì ū ú ǔ ù ǖ ǘ ǚ ǜ).
 * Checked by tools/check-pinyin-audio.mjs (schema, recordings, Latin-free speech, tone marks <-> ids).
 */
(function () {
  var App = window.App = window.App || {}; App.data = App.data || {};
  App.data.pinyin = {
    lessons: [
      /* ============================== 1 · a o e ============================== */
      {
        id: 'p1',
        title: 'a o e',
        name: '单韵母',
        intro: ['今天我们学习三个单韵母。', '@a1', '@o1', '@e1', '跟着熊猫老师一起读一读吧！'],
        steps: ['learn', 'listen', 'tones', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'a', text: 'a', kind: 'final', sound: '@a1', emoji: '😮', picture: '张大嘴巴',
            rhyme: '张大嘴巴 a a a',
            say: ['@a1', '张大嘴巴', '@a1', '@a1', '@a1'],
            tones: ['ā', 'á', 'ǎ', 'à'], toneSounds: ['@a1', '@a2', '@a3', '@a4'], write: 'a' },
          { type: 'letter', id: 'o', text: 'o', kind: 'final', sound: '@o1', emoji: '🐓', picture: '公鸡喔喔叫',
            rhyme: '圆圆嘴巴 o o o',
            say: ['@o1', '大公鸡早上叫', '@o1', '@o1', '圆圆嘴巴', '@o1'],
            tones: ['ō', 'ó', 'ǒ', 'ò'], toneSounds: ['@o1', '@o2', '@o3', '@o4'], write: 'o' },
          { type: 'letter', id: 'e', text: 'e', kind: 'final', sound: '@e1', emoji: '🦢', picture: '白鹅',
            rhyme: '扁扁嘴巴 e e e',
            say: ['@e1', '大白鹅，扁扁嘴巴', '@e1', '@e1', '@e1'],
            tones: ['ē', 'é', 'ě', 'è'], toneSounds: ['@e1', '@e2', '@e3', '@e4'], write: 'e' },
          { type: 'tip', id: 'tip-tones', title: '四个声调', text: '一声平，二声扬，三声拐弯，四声降',
            show: ['ā', 'á', 'ǎ', 'à'], showSounds: ['@a1', '@a2', '@a3', '@a4'],
            say: ['拼音有四个声调。', '第一声，平平的。', '@a1', '第二声，往上扬。', '@a2', '第三声，拐个弯。', '@a3',
              '第四声，往下降。', '@a4'] }
        ],
        letters: ['a', 'o', 'e'],
        listen: ['a', 'o', 'e'],
        tones: [
          { answer: 'á', sound: '@a2', options: ['ā', 'á', 'ǎ', 'à'] },
          { answer: 'ǒ', sound: '@o3', options: ['ō', 'ó', 'ǒ', 'ò'] },
          { answer: 'è', sound: '@e4', options: ['ē', 'é', 'ě', 'è'] },
          { answer: 'ā', sound: '@a1', options: ['ā', 'á', 'ǎ', 'à'] },
          { answer: 'ó', sound: '@o2', options: ['ō', 'ó', 'ǒ', 'ò'] },
          { answer: 'ě', sound: '@e3', options: ['ē', 'é', 'ě', 'è'] },
          { answer: 'à', sound: '@a4', options: ['ā', 'á', 'ǎ', 'à'] },
          { answer: 'ē', sound: '@e1', options: ['ē', 'é', 'ě', 'è'] }
        ]
      },

      /* ============================== 2 · i u ü ============================== */
      {
        id: 'p2',
        title: 'i u ü',
        name: '单韵母',
        intro: ['今天我们再学三个单韵母。', '@yi1', '@wu1', '@yu1', '跟着熊猫老师一起读一读吧！'],
        steps: ['learn', 'listen', 'tones', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'i', text: 'i', kind: 'final', sound: '@yi1', emoji: '👕', picture: '一件衣服',
            rhyme: '一件衣服 i i i',
            say: ['@yi1', '一件衣服，衣服的衣', '@yi1', '@yi1', '@yi1'],
            tones: ['ī', 'í', 'ǐ', 'ì'], toneSounds: ['@yi1', '@yi2', '@yi3', '@yi4'], write: 'i' },
          { type: 'letter', id: 'u', text: 'u', kind: 'final', sound: '@wu1', emoji: '🐢', picture: '乌龟',
            rhyme: '乌龟乌龟 u u u',
            say: ['@wu1', '一只乌龟，乌龟的乌', '@wu1', '@wu1', '@wu1'],
            tones: ['ū', 'ú', 'ǔ', 'ù'], toneSounds: ['@wu1', '@wu2', '@wu3', '@wu4'], write: 'u' },
          { type: 'letter', id: 'ü', text: 'ü', kind: 'final', sound: '@yu1', emoji: '🐟', picture: '一条小鱼',
            rhyme: '小鱼吐泡 ü ü ü',
            say: ['@yu1', '一条小鱼，小鱼的鱼', '@yu1', '@yu1', '@yu1'],
            tones: ['ǖ', 'ǘ', 'ǚ', 'ǜ'], toneSounds: ['@yu1', '@yu2', '@yu3', '@yu4'], write: 'ü' }
        ],
        letters: ['i', 'u', 'ü'],
        listen: ['i', 'u', 'ü'],
        tones: [
          { answer: 'ǐ', sound: '@yi3', options: ['ī', 'í', 'ǐ', 'ì'] },
          { answer: 'ú', sound: '@wu2', options: ['ū', 'ú', 'ǔ', 'ù'] },
          { answer: 'ǜ', sound: '@yu4', options: ['ǖ', 'ǘ', 'ǚ', 'ǜ'] },
          { answer: 'ī', sound: '@yi1', options: ['ī', 'í', 'ǐ', 'ì'] },
          { answer: 'ǔ', sound: '@wu3', options: ['ū', 'ú', 'ǔ', 'ù'] },
          { answer: 'ǘ', sound: '@yu2', options: ['ǖ', 'ǘ', 'ǚ', 'ǜ'] },
          { answer: 'ì', sound: '@yi4', options: ['ī', 'í', 'ǐ', 'ì'] },
          { answer: 'ū', sound: '@wu1', options: ['ū', 'ú', 'ǔ', 'ù'] }
        ]
      },

      /* ============================== 3 · b p m f ============================== */
      {
        id: 'p3',
        title: 'b p m f',
        name: '声母',
        intro: ['今天我们学习四个声母。', '@bo1', '@po1', '@mo1', '@fo2', '学会了声母，就能拼音节啦！'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'b', text: 'b', kind: 'initial', sound: '@bo1', emoji: '📻', picture: '听广播',
            rhyme: '听广播 b b b，右下半圆 b b b',
            say: ['@bo1', '听广播，右下半圆', '@bo1', '@bo1', '@bo1'], write: 'b' },
          { type: 'letter', id: 'p', text: 'p', kind: 'initial', sound: '@po1', emoji: '⛰️', picture: '爬山坡',
            rhyme: '爬山坡 p p p，右上半圆 p p p',
            say: ['@po1', '爬山坡，右上半圆', '@po1', '@po1', '@po1'], write: 'p' },
          { type: 'letter', id: 'm', text: 'm', kind: 'initial', sound: '@mo1', emoji: '✋', picture: '摸一摸',
            rhyme: '摸一摸 m m m，两个门洞 m m m',
            say: ['@mo1', '摸一摸，两个门洞', '@mo1', '@mo1', '@mo1'], write: 'm' },
          { type: 'letter', id: 'f', text: 'f', kind: 'initial', sound: '@fo2', picture: '一根拐棍',
            rhyme: '一根拐棍 f f f',
            say: ['@fo2', '像一根拐棍', '@fo2', '@fo2', '@fo2'], write: 'f' },
          { type: 'tip', id: 'tip-spell2', title: '两拼音节', text: '前音轻短后音重，两音相连猛一碰',
            show: ['b', 'a', 'bā'], showSounds: ['@bo1', '@a1', '@ba1'],
            say: ['声母和韵母碰一碰，就拼成了音节。', '声母读得又轻又短，韵母读得又响又亮，两个音快快连起来。', '@bo1', '@a1', '@ba1'] }
        ],
        letters: ['b', 'p', 'm', 'f'],
        listen: ['b', 'p', 'm', 'f'],
        spellDemo: [
          { parts: ['b', 'a'], partSounds: ['@bo1', '@a1'], result: 'bā', sound: '@ba1', word: '八', emoji: '8️⃣' },
          { parts: ['m', 'a'], partSounds: ['@mo1', '@a1'], result: 'mā', sound: '@ma1', word: '妈', emoji: '👩' },
          { parts: ['p', 'o'], partSounds: ['@po1', '@o1'], result: 'pó', sound: '@po2', word: '婆', emoji: '👵' },
          { parts: ['f', 'u'], partSounds: ['@fo2', '@wu1'], result: 'fú', sound: '@fu2', word: '福' }
        ],
        spellQuiz: [
          { answer: 'bà', sound: '@ba4', options: ['pà', 'bà', 'mà'] },
          { answer: 'mā', sound: '@ma1', options: ['mǎ', 'bā', 'mā'] },
          { answer: 'pó', sound: '@po2', options: ['pó', 'bó', 'mó'] },
          { answer: 'mǐ', sound: '@mi3', options: ['mǎ', 'bǐ', 'mǐ'] },
          { answer: 'fú', sound: '@fu2', options: ['fú', 'fó', 'pú'] },
          { answer: 'bǐ', sound: '@bi3', options: ['pǐ', 'bǐ', 'bì'] },
          { answer: 'pá', sound: '@pa2', options: ['pà', 'pá', 'bá'] },
          { answer: 'mù', sound: '@mu4', options: ['mò', 'fù', 'mù'] }
        ]
      },

      /* ============================== 4 · d t n l ============================== */
      {
        id: 'p4',
        title: 'd t n l',
        name: '声母',
        intro: ['今天我们学习四个声母。', '@de2', '@te4', '@ne4', '@le4', '学会了，又能拼出好多音节！'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'd', text: 'd', kind: 'initial', sound: '@de2', emoji: '🐴', picture: '马蹄得得',
            rhyme: '马蹄得得 d d d，左下半圆 d d d',
            say: ['@de2', '小马跑起来，马蹄响', '@de2', '@de2', '左下半圆', '@de2'], write: 'd' },
          { type: 'letter', id: 't', text: 't', kind: 'initial', sound: '@te4', emoji: '☂️', picture: '伞柄朝下',
            rhyme: '伞柄朝下 t t t',
            say: ['@te4', '一把雨伞，伞柄朝下', '@te4', '@te4', '@te4'], write: 't' },
          { type: 'letter', id: 'n', text: 'n', kind: 'initial', sound: '@ne4', emoji: '🚪', picture: '一个门洞',
            rhyme: '一个门洞 n n n',
            say: ['@ne4', '一个门洞', '@ne4', '@ne4', '@ne4'], write: 'n' },
          { type: 'letter', id: 'l', text: 'l', kind: 'initial', sound: '@le4', picture: '一根小棍',
            rhyme: '一根小棍 l l l',
            say: ['@le4', '一根小棍，直直的', '@le4', '@le4', '@le4'], write: 'l' },
          { type: 'tip', id: 'tip-nl-v', title: '两点不能丢', text: 'n 和 l 遇见 ü，两点不能丢',
            show: ['nǚ', 'lǜ'], showSounds: ['@nv3', '@lv4'],
            say: ['@ne4', '@le4', '这两个声母遇见小鱼，小鱼的两个点不能丢。', '@nv3', '女孩的女。', '@lv4', '绿色的绿。'] }
        ],
        letters: ['d', 't', 'n', 'l'],
        listen: ['d', 't', 'n', 'l'],
        spellDemo: [
          { parts: ['d', 'i'], partSounds: ['@de2', '@yi1'], result: 'dì', sound: '@di4', word: '弟', emoji: '👦' },
          { parts: ['t', 'u'], partSounds: ['@te4', '@wu1'], result: 'tù', sound: '@tu4', word: '兔', emoji: '🐰' },
          { parts: ['n', 'ü'], partSounds: ['@ne4', '@yu1'], result: 'nǚ', sound: '@nv3', word: '女', emoji: '👧' },
          { parts: ['l', 'ü'], partSounds: ['@le4', '@yu1'], result: 'lǜ', sound: '@lv4', word: '绿', emoji: '🍀' }
        ],
        spellQuiz: [
          { answer: 'dà', sound: '@da4', options: ['tà', 'dà', 'dǎ'] },
          { answer: 'tǔ', sound: '@tu3', options: ['dǔ', 'tù', 'tǔ'] },
          { answer: 'nǐ', sound: '@ni3', options: ['nǐ', 'lǐ', 'ní'] },
          { answer: 'nǚ', sound: '@nv3', options: ['lǚ', 'nǔ', 'nǚ'] },
          { answer: 'lǜ', sound: '@lv4', options: ['lǜ', 'lù', 'lì'] },
          { answer: 'dú', sound: '@du2', options: ['tú', 'dú', 'dù'] },
          { answer: 'là', sound: '@la4', options: ['nà', 'là', 'lǎ'] },
          { answer: 'tī', sound: '@ti1', options: ['dī', 'tí', 'tī'] }
        ]
      },

      /* ============================== 5 · g k h ============================== */
      {
        id: 'p5',
        title: 'g k h',
        name: '声母',
        intro: ['今天我们学习三个声母。', '@ge1', '@ke1', '@he1', '还要学习三拼音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'g', text: 'g', kind: 'initial', sound: '@ge1', emoji: '🕊️', picture: '白鸽',
            rhyme: '白鸽白鸽 g g g，像个9字 g g g',
            say: ['@ge1', '一只白鸽，像个九字', '@ge1', '@ge1', '@ge1'], write: 'g' },
          { type: 'letter', id: 'k', text: 'k', kind: 'initial', sound: '@ke1', picture: '小蝌蚪',
            rhyme: '蝌蚪蝌蚪 k k k',
            say: ['@ke1', '小蝌蚪，找妈妈', '@ke1', '@ke1', '@ke1'], write: 'k' },
          { type: 'letter', id: 'h', text: 'h', kind: 'initial', sound: '@he1', emoji: '🥤', picture: '喝水',
            rhyme: '喝水喝水 h h h，像把椅子 h h h',
            say: ['@he1', '小朋友喝水，像一把椅子', '@he1', '@he1', '@he1'], write: 'h' },
          { type: 'tip', id: 'tip-spell3', title: '三拼音节', text: '声轻介快韵母响，三音连读很顺当',
            show: ['g', 'u', 'a', 'guā'], showSounds: ['@ge1', '@wu1', '@a1', '@gua1'],
            say: ['声母、介母、韵母，三个音连起来读。', '声母读得轻，中间的介母读得快，韵母读得响亮。', '@ge1', '@wu1', '@a1', '@gua1'] }
        ],
        letters: ['g', 'k', 'h'],
        listen: ['g', 'k', 'h'],
        spellDemo: [
          { parts: ['g', 'u'], partSounds: ['@ge1', '@wu1'], result: 'gǔ', sound: '@gu3', word: '鼓', emoji: '🥁' },
          { parts: ['k', 'u'], partSounds: ['@ke1', '@wu1'], result: 'kū', sound: '@ku1', word: '哭', emoji: '😭' },
          { parts: ['h', 'u', 'a'], partSounds: ['@he1', '@wu1', '@a1'], result: 'huā', sound: '@hua1', word: '花', emoji: '🌸' },
          { parts: ['h', 'u', 'o'], partSounds: ['@he1', '@wu1', '@o1'], result: 'huǒ', sound: '@huo3', word: '火', emoji: '🔥' }
        ],
        spellQuiz: [
          { answer: 'gē', sound: '@ge1', options: ['kē', 'gē', 'hē'] },
          { answer: 'hē', sound: '@he1', options: ['hé', 'kē', 'hē'] },
          { answer: 'kū', sound: '@ku1', options: ['kū', 'gū', 'kǔ'] },
          { answer: 'huā', sound: '@hua1', options: ['guā', 'huà', 'huā'] },
          { answer: 'huǒ', sound: '@huo3', options: ['huǒ', 'guǒ', 'huó'] },
          { answer: 'guā', sound: '@gua1', options: ['kuā', 'guā', 'guǎ'] },
          { answer: 'gǔ', sound: '@gu3', options: ['kǔ', 'gǔ', 'gù'] },
          { answer: 'kè', sound: '@ke4', options: ['gè', 'hè', 'kè'] }
        ]
      },

      /* ============================== 6 · j q x ============================== */
      {
        id: 'p6',
        title: 'j q x',
        name: '声母',
        intro: ['今天我们学习三个声母。', '@ji1', '@qi1', '@xi1', '它们遇见小鱼，会发生什么呢？'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'j', text: 'j', kind: 'initial', sound: '@ji1', emoji: '🐤', picture: '小鸡',
            rhyme: '小鸡小鸡 j j j',
            say: ['@ji1', '一只小鸡，叽叽叽', '@ji1', '@ji1', '@ji1'], write: 'j' },
          { type: 'letter', id: 'q', text: 'q', kind: 'initial', sound: '@qi1', emoji: '🎈', picture: '气球',
            rhyme: '气球气球 q q q，左上半圆 q q q',
            say: ['@qi1', '一个气球，左上半圆', '@qi1', '@qi1', '@qi1'], write: 'q' },
          { type: 'letter', id: 'x', text: 'x', kind: 'initial', sound: '@xi1', emoji: '🍉', picture: '切西瓜',
            rhyme: '切开西瓜 x x x，一个叉叉 x x x',
            say: ['@xi1', '切开大西瓜，西瓜的西', '@xi1', '@xi1', '@xi1'], write: 'x' },
          { type: 'tip', id: 'tip-jqx', title: '去掉两点', text: '小ü见了 j q x，去掉两点还读ü',
            show: ['jū', 'qū', 'xū'], showSounds: ['@ju1', '@qu1', '@xu1'],
            say: ['@ji1', '@qi1', '@xi1', '小鱼的两个点，碰到这三个声母就要去掉，读音不变。', '@ju1', '@qu1', '@xu1'] }
        ],
        letters: ['j', 'q', 'x'],
        listen: ['j', 'q', 'x'],
        spellDemo: [
          { parts: ['j', 'i'], partSounds: ['@ji1', '@yi1'], result: 'jī', sound: '@ji1', word: '鸡', emoji: '🐔' },
          { parts: ['q', 'i'], partSounds: ['@qi1', '@yi1'], result: 'qī', sound: '@qi1', word: '七', emoji: '7️⃣' },
          { parts: ['j', 'ü'], partSounds: ['@ji1', '@yu1'], result: 'jú', sound: '@ju2', word: '橘', emoji: '🍊' },
          { parts: ['x', 'i', 'a'], partSounds: ['@xi1', '@yi1', '@a1'], result: 'xiā', sound: '@xia1', word: '虾', emoji: '🦐' }
        ],
        spellQuiz: [
          { answer: 'jī', sound: '@ji1', options: ['qī', 'jī', 'xī'] },
          { answer: 'qù', sound: '@qu4', options: ['jù', 'qì', 'qù'] },
          { answer: 'xǐ', sound: '@xi3', options: ['xǐ', 'xì', 'jǐ'] },
          { answer: 'jiā', sound: '@jia1', options: ['qiā', 'jiǎ', 'jiā'] },
          { answer: 'xià', sound: '@xia4', options: ['xià', 'xiā', 'jià'] },
          { answer: 'qí', sound: '@qi2', options: ['qǐ', 'qí', 'xí'] },
          { answer: 'jú', sound: '@ju2', options: ['qú', 'jú', 'jí'] },
          { answer: 'xū', sound: '@xu1', options: ['xǔ', 'qū', 'xū'] }
        ]
      },

      /* ============================== 7 · z c s ============================== */
      {
        id: 'p7',
        title: 'z c s',
        name: '平舌音',
        intro: ['今天我们学习三个平舌音声母。', '@zi1', '@ci2', '@si1', '还有三个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'z', text: 'z', kind: 'initial', sound: '@zi1', emoji: '✍️', picture: '写字',
            rhyme: '写字写字 z z z，像个2字 z z z',
            say: ['@zi1', '写字的字，像个数字二', '@zi1', '@zi1', '@zi1'], write: 'z' },
          { type: 'letter', id: 'c', text: 'c', kind: 'initial', sound: '@ci2', emoji: '🦔', picture: '小刺猬',
            rhyme: '刺猬刺猬 c c c，半个圆圈 c c c',
            say: ['@ci2', '小刺猬，像半个圆圈', '@ci2', '@ci2', '@ci2'], write: 'c' },
          { type: 'letter', id: 's', text: 's', kind: 'initial', sound: '@si1', emoji: '🐛', picture: '蚕宝宝吐丝',
            rhyme: '蚕宝宝吐丝 s s s，半个8字 s s s',
            say: ['@si1', '蚕宝宝吐丝，像半个数字八', '@si1', '@si1', '@si1'], write: 's' },
          { type: 'letter', id: 'zi', text: 'zi', kind: 'whole', sound: '@zi1', emoji: '🍇', picture: '紫葡萄',
            rhyme: '紫葡萄的紫 zǐ',
            say: ['@zi1', '这是整体认读音节，不用拼，直接读。', '紫葡萄的紫', '@zi3'],
            tones: ['zī', 'zí', 'zǐ', 'zì'], toneSounds: ['@zi1', '@zi2', '@zi3', '@zi4'] },
          { type: 'letter', id: 'ci', text: 'ci', kind: 'whole', sound: '@ci2', emoji: '🧲', picture: '磁铁',
            rhyme: '磁铁的磁 cí',
            say: ['@ci2', '这是整体认读音节，不用拼，直接读。', '磁铁的磁', '@ci2'],
            tones: ['cī', 'cí', 'cǐ', 'cì'], toneSounds: ['@ci1', '@ci2', '@ci3', '@ci4'] },
          { type: 'letter', id: 'si', text: 'si', kind: 'whole', sound: '@si1', emoji: '4️⃣', picture: '数字四',
            rhyme: '数字四 sì',
            say: ['@si1', '这是整体认读音节，不用拼，直接读。', '数字四', '@si4'],
            tones: ['sī', 'sí', 'sǐ', 'sì'], toneSounds: ['@si1', '@si2', '@si3', '@si4'] }
        ],
        letters: ['z', 'c', 's', 'zi', 'ci', 'si'],
        listen: ['z', 'c', 's'],
        spellDemo: [
          { parts: ['z', 'u'], partSounds: ['@zi1', '@wu1'], result: 'zú', sound: '@zu2', word: '足', emoji: '🦶' },
          { parts: ['c', 'a'], partSounds: ['@ci2', '@a1'], result: 'cā', sound: '@ca1', word: '擦', emoji: '🧽' },
          { parts: ['z', 'u', 'o'], partSounds: ['@zi1', '@wu1', '@o1'], result: 'zuò', sound: '@zuo4', word: '坐', emoji: '💺' },
          { parts: ['s', 'u', 'o'], partSounds: ['@si1', '@wu1', '@o1'], result: 'suǒ', sound: '@suo3', word: '锁', emoji: '🔒' }
        ],
        spellQuiz: [
          { answer: 'zì', sound: '@zi4', options: ['cì', 'zì', 'sì'] },
          { answer: 'sì', sound: '@si4', options: ['sī', 'cì', 'sì'] },
          { answer: 'cā', sound: '@ca1', options: ['cā', 'zā', 'sā'] },
          { answer: 'sè', sound: '@se4', options: ['cè', 'sà', 'sè'] },
          { answer: 'zuò', sound: '@zuo4', options: ['zuò', 'cuò', 'zuǒ'] },
          { answer: 'suǒ', sound: '@suo3', options: ['suō', 'suǒ', 'zuǒ'] },
          { answer: 'cí', sound: '@ci2', options: ['cì', 'cí', 'qí'] },
          { answer: 'zú', sound: '@zu2', options: ['zǔ', 'sú', 'zú'] }
        ]
      },

      /* ============================== 8 · zh ch sh r ============================== */
      {
        id: 'p8',
        title: 'zh ch sh r',
        name: '翘舌音',
        intro: ['今天我们学习四个声母，读的时候舌尖要翘起来。', '@zhi1', '@chi1', '@shi1', '@ri4', '还有四个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'zh', text: 'zh', kind: 'initial', sound: '@zhi1', emoji: '🕷️', picture: '蜘蛛',
            rhyme: '蜘蛛蜘蛛 zh zh zh',
            say: ['@zhi1', '一只蜘蛛，蜘蛛的蜘', '@zhi1', '@zhi1', '@zhi1'], write: 'zh' },
          { type: 'letter', id: 'ch', text: 'ch', kind: 'initial', sound: '@chi1', emoji: '🍎', picture: '吃苹果',
            rhyme: '吃个苹果 ch ch ch',
            say: ['@chi1', '吃苹果的吃', '@chi1', '@chi1', '@chi1'], write: 'ch' },
          { type: 'letter', id: 'sh', text: 'sh', kind: 'initial', sound: '@shi1', emoji: '🦁', picture: '狮子',
            rhyme: '一头狮子 sh sh sh',
            say: ['@shi1', '一头大狮子，狮子的狮', '@shi1', '@shi1', '@shi1'], write: 'sh' },
          { type: 'letter', id: 'r', text: 'r', kind: 'initial', sound: '@ri4', emoji: '☀️', picture: '红日',
            rhyme: '一轮红日 r r r',
            say: ['@ri4', '一轮红日，日出的日', '@ri4', '@ri4', '@ri4'], write: 'r' },
          { type: 'letter', id: 'zhi', text: 'zhi', kind: 'whole', sound: '@zhi1', emoji: '📄', picture: '一张纸',
            rhyme: '一张纸的纸 zhǐ',
            say: ['@zhi1', '这是整体认读音节，不用拼，直接读。', '一张纸的纸', '@zhi3'],
            tones: ['zhī', 'zhí', 'zhǐ', 'zhì'], toneSounds: ['@zhi1', '@zhi2', '@zhi3', '@zhi4'] },
          { type: 'letter', id: 'chi', text: 'chi', kind: 'whole', sound: '@chi1', emoji: '📏', picture: '尺子',
            rhyme: '尺子的尺 chǐ',
            say: ['@chi1', '这是整体认读音节，不用拼，直接读。', '尺子的尺', '@chi3'],
            tones: ['chī', 'chí', 'chǐ', 'chì'], toneSounds: ['@chi1', '@chi2', '@chi3', '@chi4'] },
          { type: 'letter', id: 'shi', text: 'shi', kind: 'whole', sound: '@shi1', emoji: '🔟', picture: '数字十',
            rhyme: '数字十 shí',
            say: ['@shi1', '这是整体认读音节，不用拼，直接读。', '数字十', '@shi2'],
            tones: ['shī', 'shí', 'shǐ', 'shì'], toneSounds: ['@shi1', '@shi2', '@shi3', '@shi4'] },
          { type: 'letter', id: 'ri', text: 'ri', kind: 'whole', sound: '@ri4', emoji: '🌅', picture: '日出',
            rhyme: '日出的日 rì',
            say: ['@ri4', '这是整体认读音节，不用拼，直接读。', '日出的日', '@ri4'],
            tones: ['rī', 'rí', 'rǐ', 'rì'], toneSounds: ['@ri1', '@ri2', '@ri3', '@ri4'] }
        ],
        letters: ['zh', 'ch', 'sh', 'r', 'zhi', 'chi', 'shi', 'ri'],
        listen: ['zh', 'ch', 'sh', 'r'],
        spellDemo: [
          { parts: ['zh', 'u'], partSounds: ['@zhi1', '@wu1'], result: 'zhū', sound: '@zhu1', word: '猪', emoji: '🐷' },
          { parts: ['ch', 'a'], partSounds: ['@chi1', '@a1'], result: 'chá', sound: '@cha2', word: '茶', emoji: '🍵' },
          { parts: ['sh', 'u'], partSounds: ['@shi1', '@wu1'], result: 'shū', sound: '@shu1', word: '书', emoji: '📖' },
          { parts: ['r', 'e'], partSounds: ['@ri4', '@e1'], result: 'rè', sound: '@re4', word: '热', emoji: '🥵' }
        ],
        spellQuiz: [
          { answer: 'rì', sound: '@ri4', options: ['lì', 'rì', 'rè'] },
          { answer: 'chē', sound: '@che1', options: ['shē', 'zhē', 'chē'] },
          { answer: 'shū', sound: '@shu1', options: ['shū', 'sū', 'chū'] },
          { answer: 'zhū', sound: '@zhu1', options: ['zū', 'chū', 'zhū'] },
          { answer: 'shí', sound: '@shi2', options: ['shí', 'shì', 'chí'] },
          { answer: 'chī', sound: '@chi1', options: ['cī', 'chī', 'zhī'] },
          { answer: 'zhǐ', sound: '@zhi3', options: ['zǐ', 'zhǐ', 'chǐ'] },
          { answer: 'rè', sound: '@re4', options: ['lè', 'rì', 'rè'] }
        ]
      },

      /* ============================== 9 · y w ============================== */
      {
        id: 'p9',
        title: 'y w',
        name: '声母',
        intro: ['今天我们学习两个声母。', '@yi1', '@wu1', '还有三个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'y', text: 'y', kind: 'initial', sound: '@yi1', emoji: '🌳', picture: '树杈',
            rhyme: '像个树杈 y y y',
            say: ['@yi1', '像个大树杈', '@yi1', '@yi1', '@yi1'], write: 'y' },
          { type: 'letter', id: 'w', text: 'w', kind: 'initial', sound: '@wu1', emoji: '🏠', picture: '屋顶',
            rhyme: '像个屋顶 w w w',
            say: ['@wu1', '小房子的屋顶，屋顶的屋', '@wu1', '@wu1', '@wu1'], write: 'w' },
          { type: 'letter', id: 'yi', text: 'yi', kind: 'whole', sound: '@yi1', emoji: '🐜', picture: '蚂蚁',
            rhyme: '小蚂蚁的蚁 yǐ',
            say: ['@yi1', '这是整体认读音节，不用拼，直接读。', '小蚂蚁的蚁', '@yi3'],
            tones: ['yī', 'yí', 'yǐ', 'yì'], toneSounds: ['@yi1', '@yi2', '@yi3', '@yi4'] },
          { type: 'letter', id: 'wu', text: 'wu', kind: 'whole', sound: '@wu1', emoji: '💃', picture: '跳舞',
            rhyme: '跳舞的舞 wǔ',
            say: ['@wu1', '这是整体认读音节，不用拼，直接读。', '跳舞的舞', '@wu3'],
            tones: ['wū', 'wú', 'wǔ', 'wù'], toneSounds: ['@wu1', '@wu2', '@wu3', '@wu4'] },
          { type: 'tip', id: 'tip-y-u', title: '大树杈和小鱼', text: '小ü见了大y，去掉两点还读ü',
            show: ['yū', 'yú', 'yǔ', 'yù'], showSounds: ['@yu1', '@yu2', '@yu3', '@yu4'],
            say: ['小鱼的两个点，遇见大树杈就要去掉，读音不变。', '@yu1', '@yu2', '@yu3', '@yu4'] },
          { type: 'letter', id: 'yu', text: 'yu', kind: 'whole', sound: '@yu1', emoji: '🌧️', picture: '下雨',
            rhyme: '下雨的雨 yǔ',
            say: ['@yu1', '这是整体认读音节，不用拼，直接读。', '下雨的雨', '@yu3'],
            tones: ['yū', 'yú', 'yǔ', 'yù'], toneSounds: ['@yu1', '@yu2', '@yu3', '@yu4'] }
        ],
        letters: ['y', 'w', 'yi', 'wu', 'yu'],
        listen: ['y', 'w', 'yi', 'wu', 'yu'],
        spellDemo: [
          { parts: ['y', 'a'], partSounds: ['@yi1', '@a1'], result: 'yā', sound: '@ya1', word: '鸭', emoji: '🦆' },
          { parts: ['y', 'a'], partSounds: ['@yi1', '@a1'], result: 'yá', sound: '@ya2', word: '牙', emoji: '🦷' },
          { parts: ['w', 'a'], partSounds: ['@wu1', '@a1'], result: 'wá', sound: '@wa2', word: '娃', emoji: '👶' },
          { parts: ['w', 'a'], partSounds: ['@wu1', '@a1'], result: 'wà', sound: '@wa4', word: '袜', emoji: '🧦' }
        ],
        spellQuiz: [
          { answer: 'yā', sound: '@ya1', options: ['yá', 'yā', 'wā'] },
          { answer: 'wá', sound: '@wa2', options: ['wà', 'yá', 'wá'] },
          { answer: 'yú', sound: '@yu2', options: ['yú', 'yǔ', 'wú'] },
          { answer: 'wǔ', sound: '@wu3', options: ['wú', 'yǔ', 'wǔ'] },
          { answer: 'yī', sound: '@yi1', options: ['yī', 'yí', 'wū'] },
          { answer: 'wǒ', sound: '@wo3', options: ['wò', 'wǒ', 'huǒ'] },
          { answer: 'yù', sound: '@yu4', options: ['yì', 'yù', 'wù'] },
          { answer: 'wà', sound: '@wa4', options: ['wǎ', 'yà', 'wà'] }
        ]
      },

      /* ============================== 10 · ai ei ui ============================== */
      {
        id: 'p10',
        title: 'ai ei ui',
        name: '复韵母',
        intro: ['今天我们学习三个复韵母。', '@ai1', '@ei1', '@wei1', '还要学会给它们标声调。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'ai', text: 'ai', kind: 'final', sound: '@ai1', emoji: '❤️', picture: '爱心',
            rhyme: '一颗爱心 ai ai ai',
            say: ['@ai1', '一颗爱心，爱心的爱', '@ai1', '@ai1', '@ai1'],
            tones: ['āi', 'ái', 'ǎi', 'ài'], toneSounds: ['@ai1', '@ai2', '@ai3', '@ai4'], write: 'ai' },
          { type: 'letter', id: 'ei', text: 'ei', kind: 'final', sound: '@ei1', emoji: '✈️', picture: '飞机',
            rhyme: '飞机飞机 ei ei ei',
            say: ['@ei1', '一架飞机，飞机的飞', '@ei1', '@ei1', '@ei1'],
            tones: ['ēi', 'éi', 'ěi', 'èi'], toneSounds: ['@ei1', '@ei2', '@ei3', '@ei4'], write: 'ei' },
          { type: 'letter', id: 'ui', text: 'ui', kind: 'final', sound: '@wei1', emoji: '🧣', picture: '围巾',
            rhyme: '一条围巾 ui ui ui',
            say: ['@wei1', '一条围巾，围巾的围', '@wei1', '@wei1', '@wei1'],
            tones: ['uī', 'uí', 'uǐ', 'uì'], toneSounds: ['@wei1', '@wei2', '@wei3', '@wei4'], write: 'ui' },
          { type: 'tip', id: 'tip-mark', title: '标调歌', text: '有a不放过，没a找o e，i u并列标在后',
            show: ['bái', 'fēi', 'shuǐ'], showSounds: ['@bai2', '@fei1', '@shui3'],
            say: ['声调要标在韵母的头上。', '两个韵母在一起，谁的嘴巴张得大，就标在谁的头上。', '@bai2', '@fei1',
              '两个韵母的嘴巴一样小，就标在后面那一个的头上。', '@shui3'] }
        ],
        letters: ['ai', 'ei', 'ui'],
        listen: ['ai', 'ei', 'ui'],
        spellDemo: [
          { parts: ['n', 'ai'], partSounds: ['@ne4', '@ai1'], result: 'nǎi', sound: '@nai3', word: '奶', emoji: '🥛' },
          { parts: ['f', 'ei'], partSounds: ['@fo2', '@ei1'], result: 'fēi', sound: '@fei1', word: '飞', emoji: '✈️' },
          { parts: ['sh', 'ui'], partSounds: ['@shi1', '@wei1'], result: 'shuǐ', sound: '@shui3', word: '水', emoji: '💧' },
          { parts: ['k', 'u', 'ai'], partSounds: ['@ke1', '@wu1', '@ai1'], result: 'kuài', sound: '@kuai4', word: '筷', emoji: '🥢' }
        ],
        spellQuiz: [
          { answer: 'bái', sound: '@bai2', options: ['pái', 'bái', 'bǎi'] },
          { answer: 'fēi', sound: '@fei1', options: ['féi', 'hēi', 'fēi'] },
          { answer: 'shuǐ', sound: '@shui3', options: ['shuǐ', 'shuì', 'suǐ'] },
          { answer: 'nǎi', sound: '@nai3', options: ['nài', 'mǎi', 'nǎi'] },
          { answer: 'hēi', sound: '@hei1', options: ['hēi', 'fēi', 'hāi'] },
          { answer: 'duì', sound: '@dui4', options: ['tuì', 'duì', 'duī'] },
          { answer: 'lái', sound: '@lai2', options: ['lài', 'lái', 'léi'] },
          { answer: 'guì', sound: '@gui4', options: ['kuì', 'guǐ', 'guì'] }
        ]
      },

      /* ============================== 11 · ao ou iu ============================== */
      {
        id: 'p11',
        title: 'ao ou iu',
        name: '复韵母',
        intro: ['今天我们再学三个复韵母。', '@ao1', '@ou1', '@you1'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'ao', text: 'ao', kind: 'final', sound: '@ao1', emoji: '🧥', picture: '棉袄',
            rhyme: '穿上棉袄 ao ao ao',
            say: ['@ao1', '一件棉袄，棉袄的袄', '@ao1', '@ao1', '@ao1'],
            tones: ['āo', 'áo', 'ǎo', 'ào'], toneSounds: ['@ao1', '@ao2', '@ao3', '@ao4'], write: 'ao' },
          { type: 'letter', id: 'ou', text: 'ou', kind: 'final', sound: '@ou1', emoji: '🐦', picture: '海鸥',
            rhyme: '海鸥海鸥 ou ou ou',
            say: ['@ou1', '一只海鸥，海鸥的鸥', '@ou1', '@ou1', '@ou1'],
            tones: ['ōu', 'óu', 'ǒu', 'òu'], toneSounds: ['@ou1', '@ou2', '@ou3', '@ou4'], write: 'ou' },
          { type: 'letter', id: 'iu', text: 'iu', kind: 'final', sound: '@you1', emoji: '🏊', picture: '游泳',
            rhyme: '游泳游泳 iu iu iu',
            say: ['@you1', '小朋友游泳，游泳的游', '@you1', '@you1', '@you1'],
            tones: ['iū', 'iú', 'iǔ', 'iù'], toneSounds: ['@you1', '@you2', '@you3', '@you4'], write: 'iu' }
        ],
        letters: ['ao', 'ou', 'iu'],
        listen: ['ao', 'ou', 'iu'],
        spellDemo: [
          { parts: ['m', 'ao'], partSounds: ['@mo1', '@ao1'], result: 'māo', sound: '@mao1', word: '猫', emoji: '🐱' },
          { parts: ['g', 'ou'], partSounds: ['@ge1', '@ou1'], result: 'gǒu', sound: '@gou3', word: '狗', emoji: '🐶' },
          { parts: ['n', 'iu'], partSounds: ['@ne4', '@you1'], result: 'niú', sound: '@niu2', word: '牛', emoji: '🐮' },
          { parts: ['n', 'i', 'ao'], partSounds: ['@ne4', '@yi1', '@ao1'], result: 'niǎo', sound: '@niao3', word: '鸟', emoji: '🐦' }
        ],
        spellQuiz: [
          { answer: 'māo', sound: '@mao1', options: ['máo', 'māo', 'miāo'] },
          { answer: 'gǒu', sound: '@gou3', options: ['kǒu', 'gòu', 'gǒu'] },
          { answer: 'niú', sound: '@niu2', options: ['niú', 'liú', 'niǔ'] },
          { answer: 'hǎo', sound: '@hao3', options: ['háo', 'kǎo', 'hǎo'] },
          { answer: 'shǒu', sound: '@shou3', options: ['shǒu', 'sǒu', 'shǎo'] },
          { answer: 'liù', sound: '@liu4', options: ['niù', 'liù', 'liú'] },
          { answer: 'jiǔ', sound: '@jiu3', options: ['jiù', 'jiǔ', 'xiǔ'] },
          { answer: 'xiǎo', sound: '@xiao3', options: ['xiào', 'jiǎo', 'xiǎo'] }
        ]
      },

      /* ============================== 12 · ie üe er ============================== */
      {
        id: 'p12',
        title: 'ie üe er',
        name: '复韵母',
        intro: ['今天我们学习两个复韵母，还有一个特殊的韵母。', '@ye1', '@yue1', '@er2', '还有两个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'ie', text: 'ie', kind: 'final', sound: '@ye1', emoji: '🥥', picture: '椰子',
            rhyme: '椰子椰子 ie ie ie',
            say: ['@ye1', '一个椰子，椰子的椰', '@ye1', '@ye1', '@ye1'],
            tones: ['iē', 'ié', 'iě', 'iè'], toneSounds: ['@ye1', '@ye2', '@ye3', '@ye4'], write: 'ie' },
          { type: 'letter', id: 'üe', text: 'üe', kind: 'final', sound: '@yue1', emoji: '🌙', picture: '月亮',
            rhyme: '弯弯月亮 üe üe üe',
            say: ['@yue1', '弯弯的月亮，月亮的月', '@yue1', '@yue1', '@yue1'],
            tones: ['üē', 'üé', 'üě', 'üè'], toneSounds: ['@yue1', '@yue2', '@yue3', '@yue4'], write: 'üe' },
          { type: 'letter', id: 'er', text: 'er', kind: 'final', sound: '@er2', emoji: '👂', picture: '耳朵',
            rhyme: '一只耳朵 er er er',
            say: ['@er2', '一只耳朵，耳朵的耳', '@er2', '@er2', '@er2'],
            tones: ['ēr', 'ér', 'ěr', 'èr'], toneSounds: ['@er1', '@er2', '@er3', '@er4'], write: 'er' },
          { type: 'letter', id: 'ye', text: 'ye', kind: 'whole', sound: '@ye1', emoji: '🍁', picture: '树叶',
            rhyme: '树叶的叶 yè',
            say: ['@ye1', '这是整体认读音节，不用拼，直接读。', '树叶的叶', '@ye4'],
            tones: ['yē', 'yé', 'yě', 'yè'], toneSounds: ['@ye1', '@ye2', '@ye3', '@ye4'] },
          { type: 'letter', id: 'yue', text: 'yue', kind: 'whole', sound: '@yue1', emoji: '🥮', picture: '月饼',
            rhyme: '月饼的月 yuè',
            say: ['@yue1', '这是整体认读音节，不用拼，直接读。', '月饼的月', '@yue4'],
            tones: ['yuē', 'yué', 'yuě', 'yuè'], toneSounds: ['@yue1', '@yue2', '@yue3', '@yue4'] }
        ],
        letters: ['ie', 'üe', 'er', 'ye', 'yue'],
        listen: ['ie', 'üe', 'er', 'ye', 'yue'],
        spellDemo: [
          { parts: ['x', 'ie'], partSounds: ['@xi1', '@ye1'], result: 'xié', sound: '@xie2', word: '鞋', emoji: '👟' },
          { parts: ['j', 'ie'], partSounds: ['@ji1', '@ye1'], result: 'jiě', sound: '@jie3', word: '姐', emoji: '👧' },
          { parts: ['x', 'üe'], partSounds: ['@xi1', '@yue1'], result: 'xuě', sound: '@xue3', word: '雪', emoji: '❄️' },
          { parts: ['x', 'üe'], partSounds: ['@xi1', '@yue1'], result: 'xué', sound: '@xue2', word: '学', emoji: '🎒' }
        ],
        spellQuiz: [
          { answer: 'ěr', sound: '@er3', options: ['ér', 'ěr', 'èr'] },
          { answer: 'xié', sound: '@xie2', options: ['xiě', 'jié', 'xié'] },
          { answer: 'xué', sound: '@xue2', options: ['xué', 'xuě', 'jué'] },
          { answer: 'yuè', sound: '@yue4', options: ['yè', 'yuē', 'yuè'] },
          { answer: 'yè', sound: '@ye4', options: ['yè', 'yě', 'yuè'] },
          { answer: 'jiě', sound: '@jie3', options: ['jiè', 'jiě', 'qiě'] },
          { answer: 'tiē', sound: '@tie1', options: ['diē', 'tiē', 'tiě'] },
          { answer: 'què', sound: '@que4', options: ['quē', 'jué', 'què'] }
        ]
      },

      /* ============================== 13 · an en in un ün ============================== */
      {
        id: 'p13',
        title: 'an en in un ün',
        name: '前鼻韵母',
        intro: ['今天我们学习五个前鼻韵母。', '@an1', '@en1', '@yin1', '@wen1', '@yun1', '还有三个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'an', text: 'an', kind: 'final', sound: '@an1', emoji: '🛎️', picture: '按铃',
            rhyme: '按一按 an an an',
            say: ['@an1', '按一按小铃，按铃的按', '@an1', '@an1', '@an1'],
            tones: ['ān', 'án', 'ǎn', 'àn'], toneSounds: ['@an1', '@an2', '@an3', '@an4'], write: 'an' },
          { type: 'letter', id: 'en', text: 'en', kind: 'final', sound: '@en1', emoji: '🌲', picture: '大森林',
            rhyme: '大森林 en en en',
            say: ['@en1', '一片大森林，森林的森', '@en1', '@en1', '@en1'],
            tones: ['ēn', 'én', 'ěn', 'èn'], toneSounds: ['@en1', '@en2', '@en3', '@en4'], write: 'en' },
          { type: 'letter', id: 'in', text: 'in', kind: 'final', sound: '@yin1', emoji: '🎵', picture: '音乐',
            rhyme: '听音乐 in in in',
            say: ['@yin1', '听音乐，音乐的音', '@yin1', '@yin1', '@yin1'],
            tones: ['īn', 'ín', 'ǐn', 'ìn'], toneSounds: ['@yin1', '@yin2', '@yin3', '@yin4'], write: 'in' },
          { type: 'letter', id: 'un', text: 'un', kind: 'final', sound: '@wen1', emoji: '🦟', picture: '蚊子',
            rhyme: '一只蚊子 un un un',
            say: ['@wen1', '一只蚊子，蚊子的蚊', '@wen1', '@wen1', '@wen1'],
            tones: ['ūn', 'ún', 'ǔn', 'ùn'], toneSounds: ['@wen1', '@wen2', '@wen3', '@wen4'], write: 'un' },
          { type: 'letter', id: 'ün', text: 'ün', kind: 'final', sound: '@yun1', emoji: '☁️', picture: '白云',
            rhyme: '一朵白云 ün ün ün',
            say: ['@yun1', '一朵白云，白云的云', '@yun1', '@yun1', '@yun1'],
            tones: ['ǖn', 'ǘn', 'ǚn', 'ǜn'], toneSounds: ['@yun1', '@yun2', '@yun3', '@yun4'], write: 'ün' },
          { type: 'tip', id: 'tip-front-nasal', title: '前鼻韵母', text: '舌尖顶住上牙床',
            show: ['an', 'en', 'in', 'un', 'ün'], showSounds: ['@an1', '@en1', '@yin1', '@wen1', '@yun1'],
            say: ['这五个韵母都是前鼻韵母。', '读的时候，舌尖顶住上牙床，声音从鼻子里出来。', '@an1', '@en1', '@yin1', '@wen1', '@yun1'] },
          { type: 'letter', id: 'yin', text: 'yin', kind: 'whole', sound: '@yin1', emoji: '🍹', picture: '饮料',
            rhyme: '饮料的饮 yǐn',
            say: ['@yin1', '这是整体认读音节，不用拼，直接读。', '饮料的饮', '@yin3'],
            tones: ['yīn', 'yín', 'yǐn', 'yìn'], toneSounds: ['@yin1', '@yin2', '@yin3', '@yin4'] },
          { type: 'letter', id: 'yun', text: 'yun', kind: 'whole', sound: '@yun1', emoji: '⚽', picture: '运动',
            rhyme: '运动的运 yùn',
            say: ['@yun1', '这是整体认读音节，不用拼，直接读。', '运动的运', '@yun4'],
            tones: ['yūn', 'yún', 'yǔn', 'yùn'], toneSounds: ['@yun1', '@yun2', '@yun3', '@yun4'] },
          { type: 'letter', id: 'yuan', text: 'yuan', kind: 'whole', sound: '@yuan1', emoji: '⭕', picture: '圆圈',
            rhyme: '圆圈的圆 yuán',
            say: ['@yuan1', '这是整体认读音节，不用拼，直接读。', '圆圈的圆', '@yuan2'],
            tones: ['yuān', 'yuán', 'yuǎn', 'yuàn'], toneSounds: ['@yuan1', '@yuan2', '@yuan3', '@yuan4'] }
        ],
        letters: ['an', 'en', 'in', 'un', 'ün', 'yin', 'yun', 'yuan'],
        listen: ['an', 'en', 'in', 'un', 'ün', 'yin', 'yun', 'yuan'],
        spellDemo: [
          { parts: ['sh', 'an'], partSounds: ['@shi1', '@an1'], result: 'shān', sound: '@shan1', word: '山', emoji: '⛰️' },
          { parts: ['m', 'en'], partSounds: ['@mo1', '@en1'], result: 'mén', sound: '@men2', word: '门', emoji: '🚪' },
          { parts: ['x', 'in'], partSounds: ['@xi1', '@yin1'], result: 'xīn', sound: '@xin1', word: '心', emoji: '❤️' },
          { parts: ['q', 'ün'], partSounds: ['@qi1', '@yun1'], result: 'qún', sound: '@qun2', word: '裙', emoji: '👗' }
        ],
        spellQuiz: [
          { answer: 'yún', sound: '@yun2', options: ['yùn', 'yún', 'yín'] },
          { answer: 'shān', sound: '@shan1', options: ['sān', 'shēn', 'shān'] },
          { answer: 'mén', sound: '@men2', options: ['mén', 'mín', 'mán'] },
          { answer: 'xīn', sound: '@xin1', options: ['jīn', 'xìn', 'xīn'] },
          { answer: 'chūn', sound: '@chun1', options: ['chūn', 'cūn', 'chún'] },
          { answer: 'qún', sound: '@qun2', options: ['xún', 'qún', 'qín'] },
          { answer: 'yuán', sound: '@yuan2', options: ['yuǎn', 'yuán', 'wán'] },
          { answer: 'wèn', sound: '@wen4', options: ['wěn', 'yùn', 'wèn'] }
        ]
      },

      /* ============================== 14 · ang eng ing ong ============================== */
      {
        id: 'p14',
        title: 'ang eng ing ong',
        name: '后鼻韵母',
        intro: ['今天我们学习四个后鼻韵母。', '@ang1', '@eng1', '@ying1', '@ong1', '还有一个整体认读音节。'],
        steps: ['learn', 'listen', 'spell', 'write', 'game'],
        cards: [
          { type: 'letter', id: 'ang', text: 'ang', kind: 'final', sound: '@ang1', emoji: '🐑', picture: '小羊',
            rhyme: '小羊小羊 ang ang ang',
            say: ['@ang1', '一只小羊，小羊的羊', '@ang1', '@ang1', '@ang1'],
            tones: ['āng', 'áng', 'ǎng', 'àng'], toneSounds: ['@ang1', '@ang2', '@ang3', '@ang4'], write: 'ang' },
          { type: 'letter', id: 'eng', text: 'eng', kind: 'final', sound: '@eng1', emoji: '💡', picture: '电灯',
            rhyme: '打开电灯 eng eng eng',
            say: ['@eng1', '打开电灯，电灯的灯', '@eng1', '@eng1', '@eng1'],
            tones: ['ēng', 'éng', 'ěng', 'èng'], toneSounds: ['@eng1', '@eng2', '@eng3', '@eng4'], write: 'eng' },
          { type: 'letter', id: 'ing', text: 'ing', kind: 'final', sound: '@ying1', emoji: '🦅', picture: '老鹰',
            rhyme: '一只老鹰 ing ing ing',
            say: ['@ying1', '一只老鹰，老鹰的鹰', '@ying1', '@ying1', '@ying1'],
            tones: ['īng', 'íng', 'ǐng', 'ìng'], toneSounds: ['@ying1', '@ying2', '@ying3', '@ying4'], write: 'ing' },
          { type: 'letter', id: 'ong', text: 'ong', kind: 'final', sound: '@ong1', emoji: '🔔', picture: '大钟',
            rhyme: '大钟大钟 ong ong ong',
            say: ['@ong1', '一口大钟，大钟的钟', '@ong1', '@ong1', '@ong1'],
            tones: ['ōng', 'óng', 'ǒng', 'òng'], toneSounds: ['@ong1', '@ong2', '@ong3', '@ong4'], write: 'ong' },
          { type: 'tip', id: 'tip-back-nasal', title: '后鼻韵母', text: '舌根往后缩',
            show: ['ang', 'eng', 'ing', 'ong'], showSounds: ['@ang1', '@eng1', '@ying1', '@ong1'],
            say: ['这四个韵母都是后鼻韵母。', '读的时候，舌根往后缩，声音从鼻子里出来。', '@ang1', '@eng1', '@ying1', '@ong1'] },
          { type: 'letter', id: 'ying', text: 'ying', kind: 'whole', sound: '@ying1', emoji: '🍒', picture: '樱桃',
            rhyme: '樱桃的樱 yīng',
            say: ['@ying1', '这是整体认读音节，不用拼，直接读。', '樱桃的樱', '@ying1'],
            tones: ['yīng', 'yíng', 'yǐng', 'yìng'], toneSounds: ['@ying1', '@ying2', '@ying3', '@ying4'] }
        ],
        letters: ['ang', 'eng', 'ing', 'ong', 'ying'],
        listen: ['ang', 'eng', 'ing', 'ong', 'ying'],
        spellDemo: [
          { parts: ['y', 'ang'], partSounds: ['@yi1', '@ang1'], result: 'yáng', sound: '@yang2', word: '羊', emoji: '🐑' },
          { parts: ['d', 'eng'], partSounds: ['@de2', '@eng1'], result: 'dēng', sound: '@deng1', word: '灯', emoji: '💡' },
          { parts: ['x', 'ing'], partSounds: ['@xi1', '@ying1'], result: 'xīng', sound: '@xing1', word: '星', emoji: '⭐' },
          { parts: ['h', 'ong'], partSounds: ['@he1', '@ong1'], result: 'hóng', sound: '@hong2', word: '红', emoji: '🔴' }
        ],
        spellQuiz: [
          { answer: 'yáng', sound: '@yang2', options: ['yíng', 'yáng', 'yǎng'] },
          { answer: 'dēng', sound: '@deng1', options: ['dōng', 'tēng', 'dēng'] },
          { answer: 'xīng', sound: '@xing1', options: ['xīng', 'xīn', 'qīng'] },
          { answer: 'hóng', sound: '@hong2', options: ['héng', 'hǒng', 'hóng'] },
          { answer: 'fēng', sound: '@feng1', options: ['fēng', 'fēn', 'hēng'] },
          { answer: 'yīng', sound: '@ying1', options: ['yīn', 'yīng', 'yíng'] },
          { answer: 'táng', sound: '@tang2', options: ['tán', 'táng', 'tíng'] },
          { answer: 'zhōng', sound: '@zhong1', options: ['zhēng', 'chōng', 'zhōng'] }
        ]
      }
    ]
  };
})();
