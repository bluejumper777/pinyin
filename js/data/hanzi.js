/* 熊猫老师 · 学写字 curriculum: 17 units x 6 first-grade characters (simple -> complex).
 * Each char: c (character), py (tone-marked pinyin of the reading taught here), word (2-char word that forces
 * that reading; spoken by TTS), wordPy, emoji (Unicode <= 11 where possible; '' = none, UI shows the word).
 * Spoken intro of a char = ['@' + App.sylId(py), word]; neutral-tone chars (们 了) use the word only.
 * Validated by tools/build-hanzi.mjs (pinyin -> syllable recording exists, stroke data, stroke names). */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  App.data = App.data || {};

  App.data.hanzi = {
    units: [
      { id: 'u1', title: '一二三', chars: [
        { c: '一', py: 'yī', word: '第一', wordPy: 'dì yī', emoji: '1️⃣' },
        { c: '二', py: 'èr', word: '第二', wordPy: 'dì èr', emoji: '2️⃣' },
        { c: '三', py: 'sān', word: '三个', wordPy: 'sān gè', emoji: '3️⃣' },
        { c: '十', py: 'shí', word: '十个', wordPy: 'shí gè', emoji: '🔟' },
        { c: '七', py: 'qī', word: '七个', wordPy: 'qī gè', emoji: '7️⃣' },
        { c: '八', py: 'bā', word: '八个', wordPy: 'bā gè', emoji: '8️⃣' }
      ] },
      { id: 'u2', title: '四五六', chars: [
        { c: '四', py: 'sì', word: '四个', wordPy: 'sì gè', emoji: '4️⃣' },
        { c: '五', py: 'wǔ', word: '五个', wordPy: 'wǔ gè', emoji: '5️⃣' },
        { c: '六', py: 'liù', word: '六个', wordPy: 'liù gè', emoji: '6️⃣' },
        { c: '九', py: 'jiǔ', word: '九个', wordPy: 'jiǔ gè', emoji: '9️⃣' },
        { c: '个', py: 'gè', word: '一个', wordPy: 'yí gè', emoji: '☝️' },
        { c: '几', py: 'jǐ', word: '几个', wordPy: 'jǐ gè', emoji: '❓' }
      ] },
      { id: 'u3', title: '我的身体', chars: [
        { c: '人', py: 'rén', word: '大人', wordPy: 'dà rén', emoji: '🧑' },
        { c: '口', py: 'kǒu', word: '口罩', wordPy: 'kǒu zhào', emoji: '😷' },
        { c: '目', py: 'mù', word: '目光', wordPy: 'mù guāng', emoji: '👀' },
        { c: '耳', py: 'ěr', word: '耳朵', wordPy: 'ěr duo', emoji: '👂' },
        { c: '手', py: 'shǒu', word: '小手', wordPy: 'xiǎo shǒu', emoji: '✋' },
        { c: '足', py: 'zú', word: '足球', wordPy: 'zú qiú', emoji: '⚽' }
      ] },
      { id: 'u4', title: '日月山川', chars: [
        { c: '日', py: 'rì', word: '日出', wordPy: 'rì chū', emoji: '🌅' },
        { c: '月', py: 'yuè', word: '月亮', wordPy: 'yuè liang', emoji: '🌙' },
        { c: '山', py: 'shān', word: '大山', wordPy: 'dà shān', emoji: '⛰️' },
        { c: '川', py: 'chuān', word: '山川', wordPy: 'shān chuān', emoji: '🏞️' },
        { c: '天', py: 'tiān', word: '蓝天', wordPy: 'lán tiān', emoji: '🌤️' },
        { c: '地', py: 'dì', word: '地球', wordPy: 'dì qiú', emoji: '🌍' }
      ] },
      { id: 'u5', title: '金木水火土', chars: [
        { c: '木', py: 'mù', word: '树木', wordPy: 'shù mù', emoji: '🌳' },
        { c: '水', py: 'shuǐ', word: '喝水', wordPy: 'hē shuǐ', emoji: '💧' },
        { c: '火', py: 'huǒ', word: '火山', wordPy: 'huǒ shān', emoji: '🌋' },
        { c: '土', py: 'tǔ', word: '土豆', wordPy: 'tǔ dòu', emoji: '🥔' },
        { c: '田', py: 'tián', word: '稻田', wordPy: 'dào tián', emoji: '🌾' },
        { c: '禾', py: 'hé', word: '禾苗', wordPy: 'hé miáo', emoji: '🌱' }
      ] },
      { id: 'u6', title: '风雨雷电', chars: [
        { c: '云', py: 'yún', word: '云朵', wordPy: 'yún duǒ', emoji: '☁️' },
        { c: '雨', py: 'yǔ', word: '下雨', wordPy: 'xià yǔ', emoji: '☔' },
        { c: '风', py: 'fēng', word: '大风', wordPy: 'dà fēng', emoji: '🌬️' },
        { c: '电', py: 'diàn', word: '闪电', wordPy: 'shǎn diàn', emoji: '⚡' },
        { c: '石', py: 'shí', word: '宝石', wordPy: 'bǎo shí', emoji: '💎' },
        { c: '竹', py: 'zhú', word: '竹子', wordPy: 'zhú zi', emoji: '🎋' }
      ] },
      { id: 'u7', title: '大小多少', chars: [
        { c: '大', py: 'dà', word: '大象', wordPy: 'dà xiàng', emoji: '🐘' },
        { c: '小', py: 'xiǎo', word: '小猫', wordPy: 'xiǎo māo', emoji: '🐱' },
        { c: '多', py: 'duō', word: '很多', wordPy: 'hěn duō', emoji: '' },
        { c: '少', py: 'shǎo', word: '很少', wordPy: 'hěn shǎo', emoji: '' },
        { c: '上', py: 'shàng', word: '向上', wordPy: 'xiàng shàng', emoji: '⬆️' },
        { c: '下', py: 'xià', word: '向下', wordPy: 'xiàng xià', emoji: '⬇️' }
      ] },
      { id: 'u8', title: '东西南北', chars: [
        { c: '左', py: 'zuǒ', word: '左边', wordPy: 'zuǒ bian', emoji: '👈' },
        { c: '右', py: 'yòu', word: '右边', wordPy: 'yòu bian', emoji: '👉' },
        { c: '中', py: 'zhōng', word: '中间', wordPy: 'zhōng jiān', emoji: '🎯' },
        { c: '东', py: 'dōng', word: '东方', wordPy: 'dōng fāng', emoji: '🌄' },
        { c: '西', py: 'xī', word: '西瓜', wordPy: 'xī guā', emoji: '🍉' },
        { c: '北', py: 'běi', word: '北极', wordPy: 'běi jí', emoji: '❄️' }
      ] },
      { id: 'u9', title: '我的家', chars: [
        { c: '爸', py: 'bà', word: '爸爸', wordPy: 'bà ba', emoji: '👨' },
        { c: '妈', py: 'mā', word: '妈妈', wordPy: 'mā ma', emoji: '👩' },
        { c: '我', py: 'wǒ', word: '我们', wordPy: 'wǒ men', emoji: '🙋' },
        { c: '你', py: 'nǐ', word: '你好', wordPy: 'nǐ hǎo', emoji: '👋' },
        { c: '他', py: 'tā', word: '他们', wordPy: 'tā men', emoji: '👦' },
        { c: '们', py: 'men', word: '人们', wordPy: 'rén men', emoji: '👪' }
      ] },
      { id: 'u10', title: '小动物', chars: [
        { c: '牛', py: 'niú', word: '小牛', wordPy: 'xiǎo niú', emoji: '🐮' },
        { c: '羊', py: 'yáng', word: '小羊', wordPy: 'xiǎo yáng', emoji: '🐑' },
        { c: '马', py: 'mǎ', word: '小马', wordPy: 'xiǎo mǎ', emoji: '🐴' },
        { c: '鸟', py: 'niǎo', word: '小鸟', wordPy: 'xiǎo niǎo', emoji: '🐦' },
        { c: '虫', py: 'chóng', word: '虫子', wordPy: 'chóng zi', emoji: '🐛' },
        { c: '鱼', py: 'yú', word: '金鱼', wordPy: 'jīn yú', emoji: '🐠' }
      ] },
      { id: 'u11', title: '花果园', chars: [
        { c: '花', py: 'huā', word: '小花', wordPy: 'xiǎo huā', emoji: '🌸' },
        { c: '草', py: 'cǎo', word: '小草', wordPy: 'xiǎo cǎo', emoji: '🌿' },
        { c: '果', py: 'guǒ', word: '苹果', wordPy: 'píng guǒ', emoji: '🍎' },
        { c: '瓜', py: 'guā', word: '南瓜', wordPy: 'nán guā', emoji: '🎃' },
        { c: '叶', py: 'yè', word: '叶子', wordPy: 'yè zi', emoji: '🍃' },
        { c: '米', py: 'mǐ', word: '米饭', wordPy: 'mǐ fàn', emoji: '🍚' }
      ] },
      { id: 'u12', title: '上学去', chars: [
        { c: '书', py: 'shū', word: '书包', wordPy: 'shū bāo', emoji: '🎒' },
        { c: '本', py: 'běn', word: '本子', wordPy: 'běn zi', emoji: '📓' },
        { c: '文', py: 'wén', word: '语文', wordPy: 'yǔ wén', emoji: '📝' },
        { c: '字', py: 'zì', word: '写字', wordPy: 'xiě zì', emoji: '✍️' },
        { c: '学', py: 'xué', word: '上学', wordPy: 'shàng xué', emoji: '🏫' },
        { c: '尺', py: 'chǐ', word: '尺子', wordPy: 'chǐ zi', emoji: '📏' }
      ] },
      { id: 'u13', title: '好朋友', chars: [
        { c: '好', py: 'hǎo', word: '很好', wordPy: 'hěn hǎo', emoji: '👍' },
        { c: '朋', py: 'péng', word: '朋友', wordPy: 'péng you', emoji: '👫' },
        { c: '友', py: 'yǒu', word: '友好', wordPy: 'yǒu hǎo', emoji: '🤝' },
        { c: '开', py: 'kāi', word: '开心', wordPy: 'kāi xīn', emoji: '😄' },
        { c: '心', py: 'xīn', word: '爱心', wordPy: 'ài xīn', emoji: '❤️' },
        { c: '同', py: 'tóng', word: '同学', wordPy: 'tóng xué', emoji: '' }
      ] },
      { id: 'u14', title: '走一走', chars: [
        { c: '走', py: 'zǒu', word: '走路', wordPy: 'zǒu lù', emoji: '🚶' },
        { c: '来', py: 'lái', word: '快来', wordPy: 'kuài lái', emoji: '🏃' },
        { c: '去', py: 'qù', word: '去玩', wordPy: 'qù wán', emoji: '🎡' },
        { c: '出', py: 'chū', word: '出发', wordPy: 'chū fā', emoji: '🚀' },
        { c: '入', py: 'rù', word: '入口', wordPy: 'rù kǒu', emoji: '' },
        { c: '飞', py: 'fēi', word: '飞机', wordPy: 'fēi jī', emoji: '✈️' }
      ] },
      { id: 'u15', title: '常用字', chars: [
        { c: '不', py: 'bù', word: '不好', wordPy: 'bù hǎo', emoji: '👎' },
        { c: '是', py: 'shì', word: '是的', wordPy: 'shì de', emoji: '🙆' },
        { c: '有', py: 'yǒu', word: '没有', wordPy: 'méi yǒu', emoji: '' },
        { c: '在', py: 'zài', word: '在家', wordPy: 'zài jiā', emoji: '🏠' },
        { c: '也', py: 'yě', word: '也是', wordPy: 'yě shì', emoji: '' },
        { c: '了', py: 'le', word: '好了', wordPy: 'hǎo le', emoji: '✅' }
      ] },
      { id: 'u16', title: '生活用品', chars: [
        { c: '车', py: 'chē', word: '汽车', wordPy: 'qì chē', emoji: '🚗' },
        { c: '门', py: 'mén', word: '大门', wordPy: 'dà mén', emoji: '🚪' },
        { c: '刀', py: 'dāo', word: '剪刀', wordPy: 'jiǎn dāo', emoji: '✂️' },
        { c: '牙', py: 'yá', word: '牙齿', wordPy: 'yá chǐ', emoji: '🦷' },
        { c: '毛', py: 'máo', word: '毛线', wordPy: 'máo xiàn', emoji: '🧶' },
        { c: '衣', py: 'yī', word: '衣服', wordPy: 'yī fu', emoji: '👕' }
      ] },
      { id: 'u17', title: '我会写', chars: [
        { c: '王', py: 'wáng', word: '国王', wordPy: 'guó wáng', emoji: '👑' },
        { c: '玉', py: 'yù', word: '玉米', wordPy: 'yù mǐ', emoji: '🌽' },
        { c: '白', py: 'bái', word: '白兔', wordPy: 'bái tù', emoji: '🐇' },
        { c: '头', py: 'tóu', word: '头发', wordPy: 'tóu fa', emoji: '💇' },
        { c: '工', py: 'gōng', word: '工人', wordPy: 'gōng rén', emoji: '👷' },
        { c: '厂', py: 'chǎng', word: '工厂', wordPy: 'gōng chǎng', emoji: '🏭' }
      ] }
    ]
  };
})();
