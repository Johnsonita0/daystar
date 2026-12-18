import { useEffect, useRef, useState } from 'react'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { parishBrand } from '../data/parishBrand.js'
import { fetchBibleChapter } from '../services/api.js'
import '../styles/carol-program.css'

const slides = [
  {
    image: '/carol/im1.jpg',
    alt: 'Woman wearing a red Christmas outfit and Santa hat',
    tag: 'Merry Christmas portrait',
    label: 'A bright greeting for the season',
  },
  {
    image: '/carol/im2.jpg',
    alt: 'Man wearing a red Christmas suit and Santa hat',
    tag: 'Festive gentleman',
    label: 'A joyful moment in red',
  },
  {
    image: '/carol/im3.jpg',
    alt: 'Couple wearing coordinated red Christmas outfits',
    tag: 'Holiday duo',
    label: 'Together in Christmas cheer',
  },
  {
    image: '/carol/im9.jpg',
    alt: 'Man wearing a red Christmas suit and Santa hat, smiling outdoors',
    tag: 'Seasonal smile',
    label: 'Warm wishes from the celebration',
  },
  {
    image: '/carol/im10.jpg',
    alt: 'Woman wearing a red Christmas dress and festive headpiece',
    tag: 'Yuletide elegance',
    label: 'Bringing sparkle to the festivities',
  },
  {
    image: '/carol/im4.jpg',
    alt: 'Two women celebrating beside a cake at a parish event',
    tag: 'Milestone moment',
    label: 'Honouring a special anniversary',
  },
  {
    image: '/carol/um5.jpg',
    alt: 'Parishioners in colorful attire gathered for a celebration',
    tag: 'Cultural gathering',
    label: 'Sharing joy in traditional style',
  },
  {
    image: '/carol/im6.jpg',
    alt: 'Woman singing into a microphone at a church lectern',
    tag: 'Voices of praise',
    label: 'Lifting song in worship',
  },
  {
    image: '/carol/im7.jpg',
    alt: 'Parishioners gathered together at a large church event',
    tag: 'Parish family',
    label: 'A gathering of faith and friendship',
  },
  {
    image: '/carol/im8.jpg',
    alt: 'Church members wearing cultural attire at a gathering',
    tag: 'Community celebration',
    label: 'United in colour and fellowship',
  },
  {
    image: '/carol/im11.png',
    alt: 'Daystar parishioners celebrating at a cultural event',
    tag: 'Parish celebration',
    label: 'Faith, culture and fellowship together',
  },
  {
    image: '/carol/im12.jpg',
    alt: 'Daystar parish community at a cultural celebration',
    tag: 'Celebration moment',
    label: 'A joyful memory from the cultural gathering',
  },
  {
    image: '/carol/im13.jpg',
    alt: 'Daystar parish community celebrating the Cultural Carol',
    tag: 'Cultural Carol moment',
    label: 'Celebrating faith, culture and fellowship',
  },
]

function shuffleSlides(items) {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
  }
  return shuffled
}

const joyToTheWorld = {
  title: 'Joy to the World!',
  verses: [
    { label: 'Verse 1 (Yoruba Version)', lyrics: 'Ayo b’aye! Oluwa de,\nK’aye gba Oba re\nKi gbogbo okan mura de,\nK’aiye korin soke\nK’aiye korin soke,\nk’aiye, k’aiye korin soke' },
    { label: 'Verse 2', lyrics: 'Joy to the earth! The Savior reigns!\nLet men their songs employ;\nWhile fields and floods, rocks, hills and plains\nRepeat the sounding joy,\nRepeat the sounding joy,\nRepeat, repeat, the sounding joy.' },
    { label: 'Verse 3', lyrics: 'No more let sins and sorrows grow,\nNor thorns infest the ground;\nHe comes to make His blessings flow\nFar as the curse is found,\nFar as the curse is found,\nFar as, far as, the curse is found.' },
    { label: 'Verse 4', lyrics: 'He rules the world with truth and grace,\nAnd makes the nations prove\nThe glories of His righteousness,\nAnd wonders of His love,\nAnd wonders of His love,\nAnd wonders, wonders, of His love.' },
  ],
}

const angelsFromTheRealms = {
  title: 'Angels from the Realms of Glory',
  verses: [
    { label: 'Verse 1', lyrics: 'Angels from the realms of glory,\nwing your flight o’er all the earth;\nye who sang creation’s story\nnow proclaim Messiah’s birth:' },
    { label: 'Refrain', lyrics: 'Come and worship, come and worship,\nworship Christ, the newborn king.' },
    { label: 'Verse 2', lyrics: 'Shepherds, in the field abiding,\nwatching o’er your flocks by night,\nGod with us is now residing;\nyonder shines the infant light:' },
    { label: 'Refrain', lyrics: 'Come and worship, come and worship,\nworship Christ, the newborn king.' },
    { label: 'Verse 3', lyrics: 'Sages, leave your contemplations,\nbrighter visions beam afar;\nseek the great Desire of nations;\nye have seen his natal star:' },
    { label: 'Refrain', lyrics: 'Come and worship, come and worship,\nworship Christ, the newborn king.' },
    { label: 'Verse 4', lyrics: 'Saints, before the altar bending,\nwatching long in hope and fear;\nsuddenly the Lord, descending,\nin his temple shall appear:' },
    { label: 'Refrain', lyrics: 'Come and worship, come and worship,\nworship Christ, the newborn king.' },
  ],
}

const silentNight = {
  title: 'Silent Night',
  verses: [
    { label: 'Verse 1', lyrics: 'Silent night, holy night,\nAll is calm, all is bright\nRound yon virgin mother and Child.\nHoly Infant so tender and mild,\nSleep in heavenly peace,\nSleep in heavenly peace.' },
    { label: 'Verse 2', lyrics: 'Silent night, holy night,\nShepherds quake at the sight;\nGlories stream from heaven afar,\nHeavenly hosts sing Alleluia!\nChrist the Savior is born,\nChrist the Savior is born.' },
    { label: 'Verse 3', lyrics: 'Silent night, holy night,\nSon of God, love’s pure light;\nRadiant beams from Thy holy face,\nWith the dawn of redeeming grace,\nJesus, Lord, at Thy birth,\nJesus, Lord, at Thy birth.' },
  ],
}

const whileShepherdsWatched = {
  title: 'While Shepherds Watched Their Flocks by Night',
  verses: [
    { label: 'Verse 1', lyrics: 'While shepherds watched their flocks by night,\nall seated on the ground;\nthe angel of the Lord came down,\nand glory shone around,\nand glory shone around.' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
    { label: 'Verse 2', lyrics: '“Fear not!” said he, for mighty dread\nhad seized their troubled mind.\n“Glad tidings of great joy I bring\nto all of humankind,\nto all of humankind.”' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
    { label: 'Verse 3', lyrics: '“To you, in David’s town, this day\nis born of David’s line\na Savior, who is Christ the Lord,\nand this shall be the sign,\nand this shall be the sign:”' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
    { label: 'Verse 4', lyrics: '“The heavenly babe you there shall find\nto human view displayed,\nall meanly wrapped in swathing bands,\nand in a manger laid,\nand in a manger laid.”' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
    { label: 'Verse 5', lyrics: 'Thus spake the seraph and forthwith\nappeared a shining throng\nof angels praising God on high,\nwho thus addressed their song,\nwho thus addressed their song:' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
    { label: 'Verse 6', lyrics: '“All glory be to God on high,\nand to the earth be peace;\ngood will henceforth from heaven to earth\nbegin and never cease,\nbegin and never cease!”' },
    { label: 'Refrain', lyrics: 'Amen, Amen, Christ the king is born\nAmen, Amen, Christ the king is born' },
  ],
}

const scriptureTranslations = [
  { id: 'KJV', label: 'King James Version' },
  { id: 'ASV', label: 'American Standard Version (1901)' },
  { id: 'WEB', label: 'World English Bible' },
  { id: 'ibo', label: 'Igbo · OICB' },
  { id: 'yor', label: 'Yoruba · OYCB' },
]

const programme = [
  { title: 'Opening prayer', duration: '5 mins', illustration: '🙏' },
  { title: 'Praise & worship', duration: '10 mins', illustration: '🎼' },
  {
    title: '1st Bible Lesson',
    duration: '5 mins',
    scripture: 'Isaiah 9:6–7',
    scriptureBook: 'ISA',
    scriptureChapter: 'ISA09',
    scriptureVerseRange: [6, 7],
    scriptureOpenTranslation: 'ibo',
    scriptureVersion: 'KJV',
    scriptureVerses: {
      KJV: [
        { number: 6, text: 'For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.' },
        { number: 7, text: 'Of the increase of his government and peace there shall be no end, upon the throne of David, and upon his kingdom, to order it, and to establish it with judgment and with justice from henceforth even for ever. The zeal of the Lord of hosts will perform this.' },
      ],
      ASV: [
        { number: 6, text: 'For unto us a child is born, unto us a son is given; and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, Mighty God, Everlasting Father, Prince of Peace.' },
        { number: 7, text: 'Of the increase of his government and of peace there shall be no end, upon the throne of David, and upon his kingdom, to establish it, and to uphold it with justice and with righteousness from henceforth even for ever. The zeal of Jehovah of hosts will perform this.' },
      ],
      WEB: [
        { number: 6, text: 'For to us a child is born. To us a son is given; and the government will be on his shoulders. His name will be called Wonderful, Counselor, Mighty God, Everlasting Father, Prince of Peace.' },
        { number: 7, text: 'Of the increase of his government and of peace there shall be no end, on David’s throne, and on his kingdom, to establish it, and to uphold it with justice and with righteousness from that time on, even forever. The zeal of Yahweh of Armies will perform this.' },
      ],
    },
    illustration: '📖',
  },
  { title: 'Joy to the World!', duration: '8 mins', hymns: [joyToTheWorld], hymnLabel: 'Hymn One', illustration: '🎵' },
  { title: 'Breakthrough prayer', duration: '5 mins', illustration: '✨' },
  {
    title: '2nd Bible Lesson',
    duration: '5 mins',
    scripture: 'Luke 2:8–14',
    scriptureBook: 'LUK',
    scriptureChapter: 'LUK02',
    scriptureVerseRange: [8, 14],
    scriptureOpenTranslation: 'ibo',
    scriptureVersion: 'KJV',
    scriptureVerses: {
      KJV: [
        { number: 8, text: 'And there were in the same country shepherds abiding in the field, keeping watch over their flock by night.' },
        { number: 9, text: 'And, lo, the angel of the Lord came upon them, and the glory of the Lord shone round about them: and they were sore afraid.' },
        { number: 10, text: 'And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.' },
        { number: 11, text: 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.' },
        { number: 12, text: 'And this shall be a sign unto you; Ye shall find the babe wrapped in swaddling clothes, lying in a manger.' },
        { number: 13, text: 'And suddenly there was with the angel a multitude of the heavenly host praising God, and saying,' },
        { number: 14, text: 'Glory to God in the highest, and on earth peace, good will toward men.' },
      ],
      ASV: [
        { number: 8, text: 'And there were shepherds in the same country abiding in the field, and keeping watch by night over their flock.' },
        { number: 9, text: 'And an angel of the Lord stood by them, and the glory of the Lord shone round about them: and they were sore afraid.' },
        { number: 10, text: 'And the angel said unto them, Be not afraid; for behold, I bring you good tidings of great joy which shall be to all the people:' },
        { number: 11, text: 'for there is born to you this day in the city of David a Saviour, who is Christ the Lord.' },
        { number: 12, text: 'And this is the sign unto you: Ye shall find a babe wrapped in swaddling clothes, and lying in a manger.' },
        { number: 13, text: 'And suddenly there was with the angel a multitude of the heavenly host praising God, and saying,' },
        { number: 14, text: 'Glory to God in the highest, And on earth peace among men in whom he is well pleased.' },
      ],
      WEB: [
        { number: 8, text: 'There were shepherds in the same country staying in the field, and keeping watch by night over their flock.' },
        { number: 9, text: 'Behold, an angel of the Lord stood by them, and the glory of the Lord shone around them, and they were terrified.' },
        { number: 10, text: 'The angel said to them, “Don’t be afraid, for behold, I bring you good news of great joy which will be to all the people.' },
        { number: 11, text: 'For there is born to you today, in David’s city, a Savior, who is Christ the Lord.' },
        { number: 12, text: 'This is the sign to you: you will find a baby wrapped in strips of cloth, lying in a feeding trough.”' },
        { number: 13, text: 'Suddenly, there was with the angel a multitude of the heavenly army praising God, and saying,' },
        { number: 14, text: '“Glory to God in the highest, on earth peace, good will toward men.”' },
      ],
    },
    illustration: '📖',
  },
  { title: 'Angels from the Realms of Glory', duration: '10 mins', hymns: [angelsFromTheRealms], hymnLabel: 'Hymn Two', illustration: '🎭' },
  { title: 'Cultural Carol · Hausa / Igbo · Group 1 & 3', duration: '20 mins', illustration: '🎭' },
  { title: 'Teens performance', duration: '10 mins', illustration: '🎤' },
  { title: 'Covenant offering', duration: '5 mins', illustration: '💛' },
  { title: 'Word', duration: '20 mins', illustration: '📜' },
  { title: 'Tithe & offering', duration: '5 mins', illustration: '🎁' },
  { title: 'Cultural Carol · South South / Yoruba · Group 2 & 4', duration: '20 mins', illustration: '🥁' },
  { title: 'While Shepherds Watched Their Flocks by Night', duration: '10 mins', hymns: [whileShepherdsWatched], hymnLabel: 'Hymn Three', illustration: '🎶' },
  {
    title: '3rd Bible Lesson',
    duration: '5 mins',
    scripture: '3 John 1:1–14',
    scriptureBook: '3JN',
    scriptureChapter: '3JN01',
    scriptureVerseRange: [1, 14],
    scriptureOpenTranslation: 'yor',
    scriptureVersion: 'KJV',
    scriptureVerses: {
      KJV: [
        { number: 1, text: 'The elder unto the wellbeloved Gaius, whom I love in the truth.' },
        { number: 2, text: 'Beloved, I wish above all things that thou mayest prosper and be in health, even as thy soul prospereth.' },
        { number: 3, text: 'For I rejoiced greatly, when the brethren came and testified of the truth that is in thee, even as thou walkest in the truth.' },
        { number: 4, text: 'I have no greater joy than to hear that my children walk in truth.' },
        { number: 5, text: 'Beloved, thou doest faithfully whatsoever thou doest to the brethren, and to strangers;' },
        { number: 6, text: 'Which have borne witness of thy charity before the church: whom if thou bring forward on their journey after a godly sort, thou shalt do well:' },
        { number: 7, text: 'Because that for his name’s sake they went forth, taking nothing of the Gentiles.' },
        { number: 8, text: 'We therefore ought to receive such, that we might be fellowhelpers to the truth.' },
        { number: 9, text: 'I wrote unto the church: but Diotrephes, who loveth to have the preeminence among them, receiveth us not.' },
        { number: 10, text: 'Wherefore, if I come, I will remember his deeds which he doeth, prating against us with malicious words: and not content therewith, neither doth he himself receive the brethren, and forbiddeth them that would, and casteth them out of the church.' },
        { number: 11, text: 'Beloved, follow not that which is evil, but that which is good. He that doeth good is of God: but he that doeth evil hath not seen God.' },
        { number: 12, text: 'Demetrius hath good report of all men, and of the truth itself: yea, and we also bear record; and ye know that our record is true.' },
        { number: 13, text: 'I had many things to write, but I will not with ink and pen write unto thee:' },
        { number: 14, text: 'But I trust I shall shortly see thee, and we shall speak face to face. Peace be to thee. Our friends salute thee. Greet the friends by name.' },
      ],
      ASV: [
        { number: 1, text: 'The elder unto Gaius the beloved, whom I love in truth.' },
        { number: 2, text: 'Beloved, I pray that in all things thou mayest prosper and be in health, even as thy soul prospereth.' },
        { number: 3, text: 'For I rejoiced greatly, when brethren came and bare witness unto thy truth, even as thou walkest in truth.' },
        { number: 4, text: 'Greater joy have I none than this, to hear of my children walking in the truth.' },
        { number: 5, text: 'Beloved, thou doest a faithful work in whatsoever thou doest toward them that are brethren and strangers withal;' },
        { number: 6, text: 'who bare witness to thy love before the church: whom thou wilt do well to set forward on their journey worthily of God:' },
        { number: 7, text: 'because that for the sake of the Name they went forth, taking nothing of the Gentiles.' },
        { number: 8, text: 'We therefore ought to welcome such, that we may be fellow-workers for the truth.' },
        { number: 9, text: 'I wrote somewhat unto the church: but Diotrephes, who loveth to have the preeminence among them, receiveth us not.' },
        { number: 10, text: 'Therefore, if I come, I will bring to remembrance his works which he doeth, prating against us with wicked words: and not content therewith, neither doth he himself receive the brethren, and them that would he forbiddeth and casteth them out of the church.' },
        { number: 11, text: 'Beloved, imitate not that which is evil, but that which is good. He that doeth good is of God: he that doeth evil hath not seen God.' },
        { number: 12, text: 'Demetrius hath the witness of all men, and of the truth itself: yea, we also bear witness; and thou knowest that our witness is true.' },
        { number: 13, text: 'I had many things to write unto thee, but I am unwilling to write them to thee with ink and pen:' },
        { number: 14, text: 'but I hope shortly to see thee, and we shall speak face to face. Peace be unto thee. The friends salute thee. Salute the friends by name.' },
      ],
      WEB: [
        { number: 1, text: 'The elder to Gaius the beloved, whom I love in truth.' },
        { number: 2, text: 'Beloved, I pray that you may prosper in all things and be healthy, even as your soul prospers.' },
        { number: 3, text: 'For I rejoiced greatly when brothers came and testified about your truth, even as you walk in truth.' },
        { number: 4, text: 'I have no greater joy than this: to hear about my children walking in truth.' },
        { number: 5, text: 'Beloved, you do a faithful work in whatever you accomplish for those who are brothers and strangers.' },
        { number: 6, text: 'They have testified about your love before the assembly. You will do well to send them forward on their journey in a way worthy of God,' },
        { number: 7, text: 'because for the sake of the Name they went out, taking nothing from the Gentiles.' },
        { number: 8, text: 'We therefore ought to receive such, that we may be fellow workers for the truth.' },
        { number: 9, text: 'I wrote to the assembly, but Diotrephes, who loves to be first among them, doesn’t accept what we say.' },
        { number: 10, text: 'Therefore, if I come, I will call attention to his deeds which he does, unjustly accusing us with wicked words. Not content with this, he doesn’t receive the brothers himself, and those who would, he forbids and throws out of the assembly.' },
        { number: 11, text: 'Beloved, don’t imitate that which is evil, but that which is good. He who does good is of God. He who does evil hasn’t seen God.' },
        { number: 12, text: 'Demetrius has the testimony of all, and of the truth itself; yes, we also testify, and you know that our testimony is true.' },
        { number: 13, text: 'I had many things to write to you, but I am unwilling to write to you with ink and pen;' },
        { number: 14, text: 'but I hope to see you soon. Then we will speak face to face. Peace be to you. The friends greet you. Greet the friends by name.' },
      ],
    },
    illustration: '📖',
  },
  { title: 'Daystar Choir', duration: '25 mins', illustration: '🎶' },
  { title: 'Announcement', duration: '5 mins', illustration: '📣' },
  {
    title: '4th Bible Lesson',
    duration: '4 mins',
    scripture: 'Luke 2:25–32',
    scriptureBook: 'LUK',
    scriptureChapter: 'LUK02',
    scriptureVerseRange: [25, 32],
    scriptureOpenTranslation: 'yor',
    scriptureVersion: 'KJV',
    scriptureVerses: {
      KJV: [
        { number: 25, text: 'And, behold, there was a man in Jerusalem, whose name was Simeon; and the same man was just and devout, waiting for the consolation of Israel: and the Holy Ghost was upon him.' },
        { number: 26, text: 'And it was revealed unto him by the Holy Ghost, that he should not see death, before he had seen the Lord’s Christ.' },
        { number: 27, text: 'And he came by the Spirit into the temple: and when the parents brought in the child Jesus, to do for him after the custom of the law,' },
        { number: 28, text: 'Then took he him up in his arms, and blessed God, and said,' },
        { number: 29, text: 'Lord, now lettest thou thy servant depart in peace, according to thy word:' },
        { number: 30, text: 'For mine eyes have seen thy salvation,' },
        { number: 31, text: 'Which thou hast prepared before the face of all people;' },
        { number: 32, text: 'A light to lighten the Gentiles, and the glory of thy people Israel.' },
      ],
      ASV: [
        { number: 25, text: 'And behold, there was a man in Jerusalem, whose name was Simeon; and this man was righteous and devout, looking for the consolation of Israel: and the Holy Spirit was upon him.' },
        { number: 26, text: 'And it had been revealed unto him by the Holy Spirit, that he should not see death, before he had seen the Lord’s Christ.' },
        { number: 27, text: 'And he came in the Spirit into the temple: and when the parents brought in the child Jesus, that they might do concerning him after the custom of the law,' },
        { number: 28, text: 'then he received him into his arms, and blessed God, and said,' },
        { number: 29, text: 'Now lettest thou thy servant depart, Lord, according to thy word, in peace;' },
        { number: 30, text: 'For mine eyes have seen thy salvation,' },
        { number: 31, text: 'Which thou hast prepared before the face of all peoples;' },
        { number: 32, text: 'A light for revelation to the Gentiles, and the glory of thy people Israel.' },
      ],
      WEB: [
        { number: 25, text: 'Behold, there was a man in Jerusalem whose name was Simeon. This man was righteous and devout, looking for the consolation of Israel, and the Holy Spirit was on him.' },
        { number: 26, text: 'It had been revealed to him by the Holy Spirit that he should not see death before he had seen the Lord’s Christ.' },
        { number: 27, text: 'He came in the Spirit into the temple. When the parents brought in the child, Jesus, that they might do concerning him according to the custom of the law,' },
        { number: 28, text: 'then he received him into his arms and blessed God, and said,' },
        { number: 29, text: '“Now you are releasing your servant, Master, according to your word, in peace;' },
        { number: 30, text: 'for my eyes have seen your salvation,' },
        { number: 31, text: 'which you have prepared before the face of all peoples;' },
        { number: 32, text: 'a light for revelation to the nations, and the glory of your people Israel.”' },
      ],
    },
    illustration: '📖',
  },
  { title: 'Silent Night', duration: '6 mins', hymns: [silentNight], hymnLabel: 'Closing Hymn', illustration: '🌙' },
  { title: 'Benediction', duration: '2 mins', illustration: '🕊️' },
]

const tabs = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'programme', label: 'Programme', icon: '☷' },
  { id: 'content', label: 'Content', icon: '♫' },
]

function durationLabel(item) {
  return item.duration
}

function durationMinutes(item) {
  return Number.parseInt(item.duration, 10)
}

function formatClockTime(totalMinutes) {
  const total = 9 * 60 + totalMinutes
  const hour24 = Math.floor(total / 60) % 24
  const minutes = total % 60
  const hour12 = hour24 % 12 || 12
  const period = hour24 >= 12 ? 'PM' : 'AM'
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`
}

function timeRange(index) {
  const startMinutes = programme
    .slice(0, index)
    .reduce((total, item) => total + durationMinutes(item), 0)
  const endMinutes = startMinutes + durationMinutes(programme[index])
  return `${formatClockTime(startMinutes)} - ${formatClockTime(endMinutes)}`
}

function parseScriptureVerses(html, [firstVerse, lastVerse]) {
  if (!html || typeof DOMParser === 'undefined') return []

  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const main = parsed.querySelector('.main')
  if (!main) return []

  const markers = Array.from(main.querySelectorAll('.verse[id^="V"]'))
  return markers.flatMap((marker, index) => {
    const number = Number(marker.id.slice(1))
    if (!Number.isInteger(number) || number < firstVerse || number > lastVerse) return []

    const range = parsed.createRange()
    range.setStartAfter(marker)
    if (markers[index + 1]) {
      range.setEndBefore(markers[index + 1])
    } else {
      range.selectNodeContents(main)
      range.setStartAfter(marker)
    }

    return [{
      number,
      text: range.toString().replace(/\s+/g, ' ').trim(),
    }]
  })
}

function ProgrammeList({ onSelect, compact = false, selectedIndex = null }) {
  return (
    <ol className={`carol-programme-list${compact ? ' is-compact' : ''}`}>
      {programme.map((item, index) => (
        <li key={item.title}>
          <button
            type="button"
            className={`carol-programme-item${selectedIndex === index ? ' is-selected' : ''}`}
            onClick={() => onSelect(item, index)}
            aria-pressed={selectedIndex === index}
          >
            <span className="carol-programme-leading">
              <span className="carol-programme-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="carol-programme-illustration" aria-hidden="true">{item.illustration}</span>
            </span>
            <span className="carol-programme-name">
              {item.hymnLabel && `${item.hymnLabel}: `}{item.title}
            </span>
            <span className="carol-programme-duration">{timeRange(index)} · {durationLabel(item)}</span>

          </button>
        </li>
      ))}
    </ol>
  )
}

function ProgrammeContent({ item, translation, onTranslationChange }) {
  const [openBibleChapter, setOpenBibleChapter] = useState(null)
  const [openBibleError, setOpenBibleError] = useState('')
  const [loadingOpenBible, setLoadingOpenBible] = useState(false)

  useEffect(() => {
    if (
      translation !== item?.scriptureOpenTranslation ||
      !item?.scriptureBook ||
      !item?.scriptureChapter
    ) {
      setOpenBibleChapter(null)
      setOpenBibleError('')
      setLoadingOpenBible(false)
      return undefined
    }

    const controller = new AbortController()
    setOpenBibleChapter(null)
    setOpenBibleError('')
    setLoadingOpenBible(true)
    fetchBibleChapter(item.scriptureOpenTranslation, item.scriptureBook, item.scriptureChapter, {
      signal: controller.signal,
    })
      .then((chapter) => {
        const verses = parseScriptureVerses(chapter.html, item.scriptureVerseRange)
        const [firstVerse, lastVerse] = item.scriptureVerseRange
        if (verses.length !== lastVerse - firstVerse + 1) {
          throw new Error(`The ${item.scriptureOpenTranslation} Bible source did not return every verse in this lesson.`)
        }
        setOpenBibleChapter({ ...chapter, verses })
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setOpenBibleError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingOpenBible(false)
      })

    return () => controller.abort()
  }, [
    item?.scriptureBook,
    item?.scriptureChapter,
    item?.scriptureOpenTranslation,
    item?.scriptureVerseRange,
    translation,
  ])

  if (!item) {
    return (
      <p className="carol-content-empty">
        Choose a programme item to see its content here.
      </p>
    )
  }

  const availableTranslations = scriptureTranslations
    .filter(({ id }) => id === 'yor' || id === 'ibo'
      ? id === item.scriptureOpenTranslation && Boolean(item.scriptureBook && item.scriptureChapter)
      : item.scriptureVerses?.[id])
    .map(({ id, label }) => ({ value: id, label }))
  const activeTranslation = item.scriptureVerses?.[translation]
    || (
      translation === item.scriptureOpenTranslation && item.scriptureBook
        ? translation
        : item.scriptureVersion
    )
  const isOpenTranslation = activeTranslation === 'yor' || activeTranslation === 'ibo'
  const activeVerses = isOpenTranslation
    ? openBibleChapter?.verses
    : item.scriptureVerses?.[activeTranslation]
  const activeTranslationLabel = { yor: 'OYCB', ibo: 'OICB' }[activeTranslation] || activeTranslation
  const openTranslationName = activeTranslation === 'ibo' ? 'Igbo' : 'Yoruba'

  return (
    <article className="carol-content-panel" aria-labelledby="carol-content-title">
      <div className="carol-content-meta">
        <span className="carol-section-label">PROGRAMME ITEM {String(item.index + 1).padStart(2, '0')}</span>
        <span>{durationLabel(item)}</span>
      </div>
      <h2 id="carol-content-title">{item.title}</h2>
      {item.scriptureVersion && (
        <div className="carol-scripture-reference">
          <span>BIBLE LESSON · {activeTranslationLabel}</span>
          {item.scripture && <strong>{item.scripture}</strong>}
          {availableTranslations.length > 1 && (
            <div className="carol-scripture-translation">
              <span>Translation</span>
              <SearchableSelect
                ariaLabel="Bible translation"
                className="carol-translation-select"
                options={availableTranslations}
                value={activeTranslation}
                onChange={onTranslationChange}
              />
            </div>
          )}
        </div>
      )}
      {activeVerses && (
        <div className="carol-scripture-text" aria-live="polite">
          {activeVerses.map((verse) => (
            <p key={verse.number}>
              <sup className="carol-scripture-verse-number" aria-label={`Verse ${verse.number}`}>{verse.number}</sup>
              {verse.text}
            </p>
          ))}
        </div>
      )}
      {isOpenTranslation && loadingOpenBible && (
        <p className="carol-scripture-status" role="status">Loading {openTranslationName} Bible lesson…</p>
      )}
      {isOpenTranslation && openBibleError && (
        <p className="carol-scripture-status is-error" role="alert">{openBibleError}</p>
      )}
      {isOpenTranslation && openBibleChapter && (
        <p className="carol-scripture-attribution">
          {openBibleChapter.translationName} · {openBibleChapter.copyright}{' '}
          <a href={openBibleChapter.sourceUrl} target="_blank" rel="noreferrer">Source text</a>
          {' · '}
          <a href={openBibleChapter.licenseUrl} target="_blank" rel="noreferrer">{openBibleChapter.license}</a>
        </p>
      )}
      {!activeVerses && !item.hymns && (
        <div className="carol-content-illustration" aria-hidden="true">
          <span>{item.illustration}</span>
          <i>✦</i>
          <i>✧</i>
        </div>
      )}
      {item.hymns && (
        <section className="carol-hymn-lyrics" aria-label="Hymn lyrics">
          {item.hymns.map((hymn) => (
            <article key={hymn.title}>
              <h3>{hymn.title}</h3>
              {hymn.verses.map((verse, verseIndex) => (
                <div key={`${verse.label}-${verseIndex}`} className="carol-hymn-verse">
                  <strong>{verse.label}</strong>
                  <p style={{ whiteSpace: 'pre-line' }}>{verse.lyrics}</p>
                </div>
              ))}
            </article>
          ))}
        </section>
      )}
    </article>
  )
}

export default function CarolProgramPage() {
  const [activeTab, setActiveTab] = useState('home')
  const [carouselSlides, setCarouselSlides] = useState(() => shuffleSlides(slides))
  const [activeSlide, setActiveSlide] = useState(-1)
  const [selectedItem, setSelectedItem] = useState(null)
  const [isPaused, setIsPaused] = useState(false)
  const [selectedTranslation, setSelectedTranslation] = useState('KJV')
  const carolVideoRef = useRef(null)

  useEffect(() => {
    if (
      activeTab !== 'home'
      || activeSlide < 0
      || isPaused
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return undefined

    const timer = window.setInterval(() => {
      setActiveSlide((current) => {
        if (current >= carouselSlides.length - 1) {
          setCarouselSlides(shuffleSlides(slides))
          return -1
        }
        return current + 1
      })
    }, 5000)

    return () => window.clearInterval(timer)
  }, [activeTab, isPaused, activeSlide, carouselSlides.length])

  function changeSlide(direction) {
    setActiveSlide((current) => {
      if (current < 0) return direction > 0 ? 0 : carouselSlides.length - 1
      if (direction > 0 && current >= carouselSlides.length - 1) {
        setCarouselSlides(shuffleSlides(slides))
        return -1
      }
      if (direction < 0 && current === 0) return -1
      return current + direction
    })
  }

  function handleVideoEnded() {
    setCarouselSlides(shuffleSlides(slides))
    setActiveSlide(0)
  }

  function handleVideoError() {
    setCarouselSlides(shuffleSlides(slides))
    setActiveSlide(0)
  }

  useEffect(() => {
    const video = carolVideoRef.current
    if (activeTab !== 'home' || activeSlide !== -1 || !video) return undefined

    if (isPaused) {
      video.pause()
      return undefined
    }

    function startPlayback() {
      if (video.paused) {
        video.play().catch(handleVideoError)
      }
    }

    video.addEventListener('loadeddata', startPlayback, { once: true })
    if (video.readyState >= 2) startPlayback()

    const fallbackTimer = window.setTimeout(() => {
      setCarouselSlides(shuffleSlides(slides))
      setActiveSlide(0)
    }, 12000)

    return () => {
      window.clearTimeout(fallbackTimer)
      video.removeEventListener('loadeddata', startPlayback)
    }
  }, [activeTab, activeSlide, isPaused])

  function handleProgrammeSelect(item, index) {
    setSelectedItem({ ...item, index })
    setActiveTab('content')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleTabSelect(tabId) {
    setActiveTab(tabId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const nextProgrammeIndex = selectedItem ? selectedItem.index + 1 : -1
  const nextProgrammeItem = programme[nextProgrammeIndex]

  return (
    <main className={`carol-page${activeTab === 'home' ? ' is-home' : ''}${activeTab === 'content' ? ' is-content' : ''}`}>
      <header className={`carol-header${activeTab === 'home' ? '' : ' is-sticky'}`}>
        <a className="carol-brand" href="/" aria-label="Daystar Parish home">
          <img src={parishBrand.logoPath} alt="" />
          <span><strong>DAYSTAR</strong><small>CAROL SERVICE</small></span>
        </a>
        <a className="carol-back-link" href="/">Daystar Parish</a>
      </header>

      <div className="carol-page-content">
        {activeTab === 'home' && (
          <section className="carol-home" aria-label="Cultural Carol home">
            <div className="carol-hero">
              <video
                ref={carolVideoRef}
                className={`carol-hero-video${activeSlide === -1 ? ' is-active' : ''}`}
                src="/vid/vid1.mp4"
                muted
                loop={false}
                playsInline
                preload="metadata"
                onEnded={handleVideoEnded}
                onError={handleVideoError}
                onStalled={handleVideoError}
                aria-label="Cultural Carol opening video"
              />
              {carouselSlides.map((slide, index) => (
                <img
                  key={slide.image}
                  className={`carol-hero-image${index === activeSlide ? ' is-active' : ''}`}
                  src={slide.image}
                  alt={slide.alt}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  aria-hidden={index !== activeSlide}
                />
              ))}
              <div className="carol-hero-shade" />
              <div className="carol-hero-copy" key={activeSlide}>
                <span className="carol-eyebrow"><i /> RCCG DAYSTAR PARISH <i /></span>
                <p className="carol-hero-kicker">CULTURAL CAROL 2026</p>
                <span className="carol-hero-tag">{activeSlide === -1 ? 'Opening celebration' : carouselSlides[activeSlide].tag}</span>
                <h1>Good Tidings<br />of Great Joy</h1>
                <p className="carol-hero-caption">{activeSlide === -1 ? 'A joyful welcome to the Carol celebration' : carouselSlides[activeSlide].label}</p>
                <p className="carol-hero-date">SUNDAY, 20 DECEMBER · 9:00 AM</p>
                <button type="button" className="carol-hero-cta" onClick={() => handleTabSelect('programme')}>
                  Explore the programme
                </button>
              </div>
              <div className="carol-carousel-controls">
                <button type="button" onClick={() => changeSlide(-1)} aria-label="Previous photo">PREV</button>
                <div className="carol-slide-dots" role="group" aria-label="Choose a photo">
                  <button
                    type="button"
                    className={`carol-slide-dot${activeSlide === -1 ? ' is-active' : ''}`}
                    aria-label="Show opening video"
                    aria-pressed={activeSlide === -1}
                    onClick={() => setActiveSlide(-1)}
                  />
                  {carouselSlides.map((slide, index) => (
                    <button
                      type="button"
                      key={slide.image}
                      className={`carol-slide-dot${index === activeSlide ? ' is-active' : ''}`}
                      aria-label={`Show photo ${index + 1}: ${slide.tag} — ${slide.label}`}
                      aria-pressed={index === activeSlide}
                      onClick={() => setActiveSlide(index)}
                    />
                  ))}
                </div>
                <span className="carol-slide-count">
                  {String(activeSlide + 2).padStart(2, '0')} / {String(carouselSlides.length + 1).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setIsPaused((paused) => !paused)}
                  aria-label={isPaused ? 'Play photo slider' : 'Pause photo slider'}
                >{isPaused ? '▶' : 'Ⅱ'}</button>
                <button type="button" onClick={() => changeSlide(1)} aria-label="Next photo">NEXT</button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'programme' && (
          <section className="carol-list-page">
            <div className="carol-section-intro">
              <span className="carol-section-label">GOOD TIDINGS OF GREAT JOY</span>
              <h1>Programme</h1>
              <p>Tap any item to view its details.</p>
            </div>
            <ProgrammeList compact selectedIndex={selectedItem?.index} onSelect={handleProgrammeSelect} />
          </section>
        )}

        {activeTab === 'content' && (
          <section className="carol-list-page">
            <div className="carol-section-intro">
              <span className="carol-section-label">CULTURAL CAROL 2026</span>
              <h1>Programme content</h1>
              <p>The selected item from the programme.</p>
            </div>
            <ProgrammeContent
              item={selectedItem}
              translation={selectedTranslation}
              onTranslationChange={setSelectedTranslation}
            />
            {selectedItem && (
              <aside className="carol-next-programme" aria-label="Continue through the programme">
                {nextProgrammeItem ? (
                  <>
                    <div className="carol-next-programme-copy">
                      <span className="carol-section-label">
                        UP NEXT · {String(nextProgrammeIndex + 1).padStart(2, '0')}
                      </span>
                      <strong>
                        {nextProgrammeItem.hymnLabel && `${nextProgrammeItem.hymnLabel}: `}
                        {nextProgrammeItem.title}
                      </strong>
                      <span>
                        {timeRange(nextProgrammeIndex)} · {durationLabel(nextProgrammeItem)}
                      </span>
                    </div>
                    <button
                      className="carol-next-programme-button"
                      type="button"
                      onClick={() => handleProgrammeSelect(nextProgrammeItem, nextProgrammeIndex)}
                    >
                      Open next content
                    </button>
                  </>
                ) : (
                  <>
                    <div className="carol-next-programme-copy">
                      <span className="carol-section-label">END OF PROGRAMME</span>
                      <strong>You’ve reached the final programme item.</strong>
                    </div>
                    <button
                      className="carol-next-programme-button"
                      type="button"
                      onClick={() => handleTabSelect('programme')}
                    >
                      Return to programme list
                    </button>
                  </>
                )}
              </aside>
            )}
          </section>
        )}
      </div>

      {activeTab === 'content' && (
        <div className="carol-content-return-bar">
          <button type="button" onClick={() => handleTabSelect('programme')}>
            Return to programme list
          </button>
        </div>
      )}

      <nav className="carol-bottom-nav" aria-label="Carol service navigation">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={`carol-bottom-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => handleTabSelect(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <span className="carol-tab-icon" aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

    </main>
  )
}
