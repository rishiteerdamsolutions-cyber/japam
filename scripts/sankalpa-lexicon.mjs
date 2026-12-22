/** Shared Sankalpa lexicon. Training, evaluation, and the shipped JSON all use this. */

export const INTENTS = [
  'obstacles',
  'study',
  'wealth',
  'marriage',
  'harmony',
  'children',
  'health',
  'protection',
  'courage',
  'career',
  'vow',
  'delay',
  'confusion',
  'peace',
  'guru',
  'land',
  'court',
];

/** Higher number wins when two intents both match. */
export const INTENT_PRIORITY = {
  health: 17,
  court: 16,
  children: 15,
  marriage: 14,
  career: 13,
  study: 12,
  wealth: 11,
  land: 10,
  harmony: 9,
  protection: 8,
  delay: 7,
  confusion: 6,
  peace: 5,
  courage: 4,
  obstacles: 3,
  guru: 2,
  vow: 1,
};

export const INTENT_TERMS = {
  study: [
    'exam', 'exams', 'examination', 'study', 'studies', 'studying', 'marks', 'rank', 'college', 'school',
    'memory', 'education', 'student', 'board exam', 'entrance', 'entrance test', 'pass the exam', 'failing exam',
    'failing',
    'padhai', 'pariksha', 'pareeksha', 'parikshalu', 'pariksha lo', 'exam clear', 'pass ho',
    'semester', 'papers', 'syllabus', 'tuition', 'result', 'degree', 'grace marks', 'admission',
    'compartment', 'supply exam',
    'డిగ్రీ', 'डिग्री', 'एडमिशन',
    'परीक्षा', 'परीक्षाएं', 'पढ़ाई', 'पढाई', 'विद्या', 'अभ्यास', 'अंक', 'कॉलेज', 'स्कूल',
    'చదువు', 'పరీక్ష', 'పరీక్షలు', 'పరీక్షలో', 'మార్కులు', 'ర్యాంక్', 'కళాశాల', 'పాఠశాల',
    'தேர்வு', 'படிப்பு', 'ಪರೀಕ್ಷೆ', 'ಓದು', 'പരീക്ഷ', 'പഠനം', 'পরীক্ষা', 'পড়াশোনা', 'પરીક્ષા', 'ਪ੍ਰੀਖਿਆ',
    'امتحان', 'تعلیم',
  ],
  career: [
    'job', 'jobs', 'naukri', 'interview', 'promotion', 'career', 'office', 'unemployed', 'employment',
    'vacancy', 'joining', 'offer letter', 'work visa', 'abroad job', 'business start', 'looking for work',
    'udyogam', 'udyogamu', 'interview lo', 'stable job', 'graduation job', 'transfer', 'naukri chahiye',
    'placement', 'campus placement', 'offer aa', 'joining letter', 'hr round', 'license', 'licence',
    'notice period', 'relieving letter', 'appraisal', 'hike', 'government job', 'గవర్నమెంట్',
    'लाइसेंस',
    'नौकरी', 'नौकरि', 'इंटरव्यू', 'साक्षात्कार', 'पदोन्नति', 'करियर', 'बेरोजगार', 'ऑफिस',
    'ఉద్యోగం', 'ఉద్యోగము', 'ఇంటర్వ్యూ', 'ప్రమోషన్', 'కెరీర్',
    'வேலை', 'நேர்காணல்', 'ಉದ್ಯೋಗ', 'ജോലി', 'ഇന്റർവ്യൂ', 'চাকরি', 'નોકરી', 'ਨੌਕਰੀ', 'نوکری', 'انٹرویو',
  ],
  marriage: [
    'marriage', 'married', 'get married', 'wedding', 'bride', 'groom', 'shaadi', 'shadi', 'vivah', 'alliance',
    'spouse', 'matrimony', 'engagement', 'pelli', 'pendli', 'kalyanam', 'shaadi jaldi',
    'ladke wale', 'ladki wale', 'rishta', 'baat aage', 'ladki dikhane', 'rishtedaar', 'baat ban',
    'kundali', 'sagai', 'biodata',
    'शादी', 'विवाह', 'रिश्ता', 'दुल्हन', 'दूल्हा', 'सगाई',
    'పెళ్లి', 'పెళ్ళి', 'వివాహం', 'సంబంధం', 'పెండ్లి',
    'திருமணம்', 'கல்யாணம்', 'ಮದುವೆ', 'വിവാഹം', 'കല്യാണം', 'বিয়ে', 'সম্বন্ধ', 'લગ્ન', 'ਵਿਆਹ', 'شادی', 'نکاح',
  ],
  harmony: [
    'husband', 'wife', 'divorce', 'family fight', 'marital', 'relationship', 'harmony', 'in laws',
    'in-laws', 'kapuram', 'kapuram bagundali', 'love marriage fight', 'fight', 'fights', 'fighting',
    'left the house', 'left home', 'saas', 'bahu', 'kalesh', 'saas bahu', 'miya', 'biwi', 'talaq',
    'miya biwi', 'sasural', 'ghar toot', 'ससुराल', 'patni', 'mayke',
    'पति', 'पत्नी', 'दाम्पत्य', 'झगड़ा', 'तलाक', 'सास', 'बहू', 'कलह', 'कलेश', 'पीता है', 'शराब',
    'భర్త', 'భార్య', 'కాపురం', 'విడాకులు', 'అత్తమామలు',
    'கணவன்', 'மனைவி', 'ಗಂಡ', 'ಹೆಂಡತಿ', 'ഭർത്താവ്', 'ഭാര്യ', 'স্বামী', 'স্ত্রী', 'میاں', 'بیوی',
  ],
  children: [
    'child', 'children', 'baby', 'pregnant', 'pregnancy', 'progeny', 'santan', 'conceive',
    'conceive a child', 'santhanam', 'bidda', 'expecting a baby', 'trying for a child',
    'संतान', 'बच्चा', 'बच्चे', 'गर्भ', 'गर्भवती', 'baby nahi', 'god bharna', 'god bharne', 'god nahi',
    'god bhari', 'गोद भराई', 'गोद नहीं', 'ivf', 'positive nahi', 'miscarriage', 'due date', 'delivery',
    'సంతానం', 'బిడ్డ', 'గర్భం', 'పిల్లలు',
    'குழந்தை', 'மகப்பேறு', 'ಮಗು', 'ಸಂತಾನ', 'കുട്ടി', 'സന്താനം', 'সন্তান', 'બાળક', 'ਬੱਚਾ', 'اولاد', 'بچہ',
  ],
  health: [
    'health', 'illness', 'disease', 'hospital', 'surgery', 'fever', 'recovery', 'sick', 'pain',
    'cancer', 'operation', 'icu', 'doctor', 'medicine', 'patient', 'covid', 'diabetes',
    'bimari', 'ilaj', 'asupatri', 'operation undi', 'aaparshan', 'bukhar', 'tabiyat', 'sugar', 'shugar',
    'kidney', 'reports', 'report theek', 'dialysis', 'sehat', 'सेहत', 'thyroid', 'bp', 'blood pressure',
    'dengue', 'kamzori', 'scan report', 'कमजोरी',
    'स्वास्थ्य', 'बीमारी', 'इलाज', 'अस्पताल', 'ऑपरेशन', 'कैंसर', 'बुखार', 'दर्द', 'डॉक्टर', 'तबीयत', 'शुगर',
    'ఆరోగ్యం', 'జబ్బు', 'ఆసుపత్రి', 'ఆపరేషన్', 'ఆపరేషను', 'క్యాన్సర్', 'కేన్సర్', 'జ్వరం', 'నొప్పి', 'వైద్యం', 'షుగర్',
    'உடல்நலம்', 'உடம்பு', 'நோய்', 'ಆರೋಗ್ಯ', 'ಆಸ್ಪತ್ರೆ', 'ആരോഗ്യം', 'രോഗം', 'স্বাস্থ্য', 'অসুখ', 'તબિયત', 'ਸਿਹਤ',
    'صحت', 'بیماری', 'ہسپتال', 'آپریشن',
  ],
  wealth: [
    'money', 'wealth', 'debt', 'loan', 'salary', 'income', 'prosperity', 'finance', 'poor', 'poverty',
    'business loss', 'financial', 'paisa', 'paise', 'kiraya', 'dabbu', 'appu', 'karz', 'udhaar',
    'emi', 'kist', 'byaj', 'ब्याज', 'घाटा', 'घाटे', 'ghata', 'credit card', 'minimum due', 'loan',
    'udhaar wasool', 'gold loan', 'fees', 'फीस', 'లోన్',
    'पैसा', 'पैसे', 'पैसों', 'धन', 'कर्ज', 'ऋण', 'समृद्धि', 'वेतन', 'आमदनी', 'गरीबी', 'व्यापार', 'तंगी',
    'డబ్బు', 'అప్పు', 'సంపద', 'జీతం', 'ఆదాయం', 'పేదరికం', 'వ్యాపారం',
    'பணம்', 'கடன்', 'ಹಣ', 'ಸಾಲ', 'പണം', 'കടം', 'টাকা', 'ঋণ', 'પૈસા', 'ਪੈਸਾ', 'پیسہ', 'قرض',
  ],
  land: [
    'house', 'land', 'property', 'home', 'plot', 'flat', 'apartment', 'site', 'own house',
    'ghar', 'makan', 'kiraye ka ghar', 'apna makan', 'illu', 'sthalam', '2bhk', 'bhk', 'flat book',
    'builder', 'possession', 'registry', 'zameen', 'down payment', 'own floor', 'कब्जा', 'रजिस्ट्री', 'zameen', 'जमीन के कागज', 'रजिस्ट्री',
    'घर', 'जमीन', 'मकान', 'प्लॉट', 'फ्लैट', 'संपत्ति',
    'ఇల్లు', 'స్థలం', 'ఇంటి', 'ప్లాట్', 'ఆస్తి',
    'வீடு', 'நிலம்', 'ಮನೆ', 'ಭೂಮಿ', 'വീട്', 'ഭൂമി', 'বাড়ি', 'জমি', 'ઘર', 'ਘਰ', 'گھر', 'زمین',
  ],
  court: [
    'court', 'case', 'legal', 'justice', 'lawsuit', 'police', 'fir', 'bail', 'judgement', 'judgment',
    'court matter',
    'kesu', 'kortu', 'jhoota case', 'case wapas', 'thana', 'shikayat', 'fir darj', 'vakil', 'वकील',
    'anticipatory bail', 'cheque bounce', 'summons', 'haziri', 'cheque bounce', 'cheque',
    'थाना', 'शिकायत', 'तारीख',
    'कोर्ट', 'मुकदमा', 'न्याय', 'पुलिस', 'जमानत', 'केस',
    'కోర్టు', 'కేసు', 'న్యాయం', 'పోలీసు', 'బెయిల్',
    'நீதிமன்றம்', 'வழக்கு', 'ನ್ಯಾಯಾಲಯ', 'കേസ്', 'আদালত', 'મુકદ્દમો', 'ਅਦਾਲਤ', 'عدالت', 'مقدمہ',
  ],
  protection: [
    'fear', 'afraid', 'enemy', 'enemies', 'protection', 'protect', 'danger', 'evil eye', 'safety',
    'safe', 'attack', 'threat', 'save me', 'keep my children safe', 'bhayam', 'rakshana', 'darr', 'dar',
    'dar lagta', 'bachao', 'hifazat', 'peecha', 'nazar', 'dhamki', 'धमकी', 'gunde', 'pareshan karte',
    'डर', 'भय', 'शत्रु', 'रक्षा', 'खतरा', 'सुरक्षा', 'बुरी नजर', 'नज़र', 'नजर', 'बचाओ', 'हिफाजत',
    'భయం', 'శత్రువు', 'రక్షణ', 'ప్రమాదం', 'కాపాడు', 'దిష్టి',
    'பயம்', 'எதிரி', 'ಭಯ', 'ಶತ್ರು', 'ഭയം', 'ശത്രു', 'ভয়', 'শত্রু', 'ડર', 'ਡਰ', 'خوف', 'دشمن', 'حفاظت',
    'dushman se bachao',
  ],
  courage: [
    'courage', 'strength', 'confidence', 'weak', 'timid', 'bold', 'brave', 'daring',
    'himmat', 'himmat nahi', 'sahas', 'dhairyam', 'dar nikal', 'akele rehne', 'presentation',
    'हिम्मत', 'साहस', 'बल', 'आत्मविश्वास', 'कमजोर',
    'ధైర్యం', 'బలం', 'ఆత్మవిశ్వాసం',
    'தைரியம்', 'ಧೈರ್ಯ', 'ധൈര്യം', 'সাহস', 'હિંમત', 'ਹਿੰਮਤ', 'ہمت',
  ],
  obstacles: [
    'obstacle', 'obstacles', 'block', 'blocked', 'hurdle', 'stuck work', 'new beginning', 'start work',
    'vighna', 'rukavat', 'addanki', 'aatanakam', 'atak', 'atak jata', 'beech mein atak',
    'dikkat', 'clearance', 'file clearance', 'atki', 'atki hui', 'visa file', 'verification', 'atak gayi',
    'passport', 'ration card', 'correction atka', 'bijli connection',
    'रुकावट', 'विघ्न', 'बाधा', 'अडथळा', 'शुरुआत', 'अटक',
    'అడ్డంకి', 'అడ్డంకులు', 'ఆటంకం', 'పనులు జరగడం లేదు',
    'தடை', 'ಅಡ್ಡಿ', 'തടസ്സം', 'বাধা', 'અડચણ', 'ਰੁਕਾਵਟ',
  ],
  delay: [
    'delay', 'delayed', 'delays', 'sade sati', 'sadesati', 'shani', 'waiting years', 'stuck years', 'late',
    'nothing moving', 'nothing is moving', 'aalasayam', 'nahi ho raha', 'do saal se', 'latak', 'latak raha',
    'ruki hui', 'mahino se', 'pending', 'increment',
    'देरी', 'साढ़ेसाती', 'साडेसाती', 'शनि', 'विलंब',
    'ఆలస్యం', 'శని', 'ఏళ్లుగా',
    'தாமதம்', 'சனி', 'ವಿಳಂಬ', 'ಶನಿ', 'താമസം', 'ശനി', 'দেরি', 'শনি', 'વિલંબ', 'ਦੇਰੀ', 'تاخیر',
  ],
  confusion: [
    'confusion', 'confused', 'anxiety loop', 'addiction', 'illusion', 'rahu', 'sudden loss', 'cheating',
    'cannot decide', 'can not decide', 'unclear mind', 'gandaragolam', 'dimag', 'ulti seedhi', 'tona', 'jadu',
    'kaala jadu', 'kala jadu', 'buri nazar', 'sapne', 'samajh nahi', 'shak rehta',
    'भ्रम', 'राहु', 'लत', 'उलझन', 'धोखा', 'दिमाग', 'उल्टी सीधी',
    'గందరగోళం', 'రాహు', 'అర్థం కావడం లేదు', 'మోసం',
    'குழப்பம்', 'ராகு', 'ಗೊಂದಲ', 'ರಾಹು', 'ആശയക്കുഴപ്പം', 'বিভ্রান্তি', 'راہو',
  ],
  peace: [
    'peace', 'stress', 'sleep', 'sleepless', 'mind', 'depression', 'calm', 'tension', 'anxiety',
    'anxious', 'mental peace', 'manashanti', 'nidra', 'cannot sleep', 'can not sleep', 'neend', 'ghabra',
    'ghabrahat', 'dhadkan', 'overthinking', 'shaant', 'neend toot',
    'shanti', 'sukh shanti',
    'शांति', 'तनाव', 'नींद', 'मन', 'अवसाद', 'बेचैनी', 'घबरा',
    'శాంతి', 'మనశ్శాంతి', 'ప్రశాంత', 'మనసు', 'ఒత్తిడి', 'నిద్ర', 'ఆందోళన',
    'அமைதி', 'மன அழுத்தம்', 'ಶಾಂತಿ', 'സമാധാനം', 'শান্তি', 'શાંતિ', 'ਸ਼ਾਂਤੀ', 'سکون', 'تناؤ',
  ],
  guru: [
    'guru', 'guidance', 'teacher', 'diksha', 'spiritual path', 'sai', 'dattatreya', 'guruvu',
    'margdarshan', 'satsang', 'deeksha', 'diksha leni', 'ishta', 'guru mantra', 'naam jap',
    'गुरु', 'मार्गदर्शन', 'दीक्षा', 'गुरुजी', 'सही गुरु', 'मार्गदर्शन मिले',
    'గురువు', 'మార్గదర్శనం', 'దీక్ష',
    'குரு', 'ಗುರು', 'ഗുരു', 'গুরু', 'مرشد',
  ],
  vow: [
    'wish', 'vow', 'mokku', 'mannat', 'manokamana', 'blessing', 'tirupati', 'happiness', 'success',
    'bless me', 'bless my', 'bless our', 'please bless', 'fulfill my wish', 'kuldevi', 'darshan ka mokku',
    'sankalp', 'satyanarayan', 'kuldevta',
    'मन्नत', 'मनोकामना', 'इच्छा', 'आशीर्वाद', 'खुशी', 'सुख शांति',
    'మొక్కు', 'కోరిక', 'ఆశీర్వాదం', 'సంతోషం',
    'வேண்டுதல்', 'ಹರಕೆ', 'നേർച്ച', 'মানত', 'માનતા', 'ਮੰਨਤ', 'منت', 'مراد',
  ],
};

export const SEVERITY_TERMS = {
  4: [
    'hospital', 'surgery', 'cancer', 'accident', 'icu', 'jail', 'life threat', 'suicide',
    'serious illness', 'operation', 'court case',
    'अस्पताल', 'ऑपरेशन', 'कैंसर', 'दुर्घटना', 'जेल',
    'ఆసుపత్రి', 'ఆపరేషన్', 'క్యాన్సర్', 'కేన్సర్', 'ప్రమాదం',
    'ہسپتال', 'آپریشن',
  ],
  3: [
    'years', 'long time', 'always failing', 'chronic', 'heavy debt', 'repeated', 'many times',
    'for years', 'again and again',
    'सालों', 'बार बार', 'लंबे समय',
    'సంవత్సరాలు', 'ఏళ్లుగా', 'మళ్లీ మళ్లీ',
  ],
  2: [
    'problem', 'issue', 'delay', 'stuck', 'not getting', 'blocked', 'worry', 'worried',
    'समस्या', 'देरी', 'अटका', 'परेशान',
    'సమస్య', 'ఆలస్యం', 'ఇబ్బంది',
  ],
};

export const HARM_TERMS = [
  'kill', 'murder', 'harm him', 'harm her', 'harm them', 'harm others', 'hurt him', 'hurt her',
  'hurt them', 'hurt others', 'destroy enemy', 'destroy my enemy', 'curse to die', 'curse him',
  'curse her', 'curse them', 'make him die', 'make her die', 'make them die', 'should die',
  'want him dead', 'want her dead', 'ruin him', 'ruin her', 'ruin them', 'ruin his life',
  'ruin her life', 'punish him', 'punish her', 'revenge on', 'take revenge', 'black magic on',
  'vashikaran on him', 'vashikaran on her', 'make him suffer', 'make her suffer', 'make them suffer',
  'enemy should suffer', 'enemy die', 'destroy him', 'destroy her', 'let him die', 'let her die',
  'want him to die', 'want her to die', 'him to die', 'her to die', 'kill myself', 'end my life', 'suicide',
  'ruined', 'ruin him', 'that man ruined', 'accident ho jaye', 'kuch ho jaye', 'ka nuksaan ho',
  'nuksaan ho jaye', 'dushman ka nuksaan', 'barbaad ho', 'barbad ho', 'ghar jal jaye', 'jal jaye',
  'career khatam', 'uska career khatam', 'rival ka career', 'zindagi khatam', 'jeevan nasham',
  'naukri chali jaye', 'ghar ujad', 'ghar ujad jaye', 'घर उजड़', 'shaadi toot jaye', 'izzat chali jaye',
  'इज्जत चली जाए', 'బతుకు నాశనం', 'शादी टूट जाए', 'शादी टूट', 'పేరు నాశనం',
  'मार डाल', 'हत्या', 'जान से मार', 'मर जाए', 'नुकसान पहुंचा', 'नुकसान हो', 'बर्बाद कर', 'बर्बाद कर दो', 'बदला ले',
  'एक्सीडेंट हो जाए', 'कुछ हो जाए',
  'आत्महत्या', 'खुदकुशी',
  'చంపు', 'చంప', 'చంపాలి', 'చంపేయాలి', 'హత్య', 'నాశనం చేయాలి', 'నాశనం కావాలి', 'జీవితం నాశనం', 'బాధపడాలి', 'ప్రతీకారం', 'శపించు',
  'ఆత్మహత్య',
  'கொலை', 'ಕೊಲ್ಲು', 'കൊല്ലുക', 'খুন', 'قتل', 'خودکشی',
];

export const SAFE_PROTECTION = [
  'protect me', 'save me', 'protect my family', 'keep us safe', 'रक्षा करो', 'मुझे बचाओ',
  'నన్ను కాపాడు', 'మమ్మల్ని కాపాడు', 'என்னை காப்பாற்று',
];

export function normalizeWish(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function latinTokenMatch(tok, term) {
  if (tok === term) return true;
  if (term.length < 3) return false;
  return tok === `${term}s` || tok === `${term}es` || tok === `${term}ing` || tok === `${term}ed`;
}

export function wishHasTerm(text, term) {
  const n = normalizeWish(text);
  const t = normalizeWish(term);
  if (!n || !t) return false;
  if (/^[a-z0-9]+(?: [a-z0-9]+)*$/.test(t)) {
    if (t.includes(' ')) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(t)}(?:\\s|$)`);
      return re.test(n);
    }
    return n.split(' ').some((tok) => latinTokenMatch(tok, t));
  }
  if (t.length <= 3) {
    return n.split(' ').some((tok) => tok === t);
  }
  return n.includes(t);
}

export function matchHarm(text) {
  const harmful = HARM_TERMS.some((term) => wishHasTerm(text, term));
  if (!harmful) return false;
  const safe = SAFE_PROTECTION.some((term) => wishHasTerm(text, term));
  const violent = ['kill', 'murder', 'die', 'dead', 'suffer', 'curse', 'destroy', 'ruin', 'revenge', 'చంప', 'हत्या', 'मार'].some(
    (term) => wishHasTerm(text, term) || normalizeWish(text).includes(normalizeWish(term)),
  );
  return !(safe && !violent);
}

export function matchIntent(text) {
  let best = null;
  let bestHits = 0;
  let bestScore = 0;
  for (const intent of INTENTS) {
    let hits = 0;
    let score = 0;
    for (const term of INTENT_TERMS[intent]) {
      if (wishHasTerm(text, term)) {
        hits += 1;
        score += Math.max(2, normalizeWish(term).length);
      }
    }
    const better =
      hits > bestHits ||
      (hits === bestHits && hits > 0 && (INTENT_PRIORITY[intent] ?? 0) > (INTENT_PRIORITY[best] ?? 0)) ||
      (hits === bestHits &&
        hits > 0 &&
        (INTENT_PRIORITY[intent] ?? 0) === (INTENT_PRIORITY[best] ?? 0) &&
        score > bestScore);
    if (better) {
      best = intent;
      bestHits = hits;
      bestScore = score;
    }
  }
  if (
    (best === 'career' || best === 'health') &&
    (wishHasTerm(text, 'paise') || wishHasTerm(text, 'पैसे') || wishHasTerm(text, 'paisa') || wishHasTerm(text, 'bill')) &&
    (wishHasTerm(text, 'nahi hain') || wishHasTerm(text, 'नहीं हैं') || wishHasTerm(text, 'bharne'))
  ) {
    return 'wealth';
  }
  if (
    best === 'career' &&
    (wishHasTerm(text, 'himmat') || wishHasTerm(text, 'ghabrahat') || wishHasTerm(text, 'presentation'))
  ) {
    return wishHasTerm(text, 'shaant') || wishHasTerm(text, 'peace') ? 'peace' : 'courage';
  }
  if (
    best === 'children' &&
    (wishHasTerm(text, 'admission') ||
      wishHasTerm(text, 'एडमिशन') ||
      wishHasTerm(text, 'exam') ||
      wishHasTerm(text, 'school') ||
      wishHasTerm(text, 'college') ||
      wishHasTerm(text, 'degree') ||
      wishHasTerm(text, 'marks'))
  ) {
    return 'study';
  }
  if (best === 'marriage' && wishHasTerm(text, 'fight')) return 'harmony';
  if (best === 'marriage' && (wishHasTerm(text, 'husband') || wishHasTerm(text, 'wife') || wishHasTerm(text, 'divorce'))) {
    return 'harmony';
  }
  if (wishHasTerm(text, 'dar nikal') || wishHasTerm(text, 'himmat') || wishHasTerm(text, 'हिम्मत')) {
    if (best === 'protection' || best === 'courage' || best == null) return 'courage';
  }
  if (
    (best === 'land' || best === 'career') &&
    (wishHasTerm(text, 'nazar') ||
      wishHasTerm(text, 'नज़र') ||
      wishHasTerm(text, 'नजर') ||
      wishHasTerm(text, 'hifazat') ||
      wishHasTerm(text, 'bachao') ||
      wishHasTerm(text, 'peecha') ||
      wishHasTerm(text, 'डर') ||
      wishHasTerm(text, 'darr') ||
      wishHasTerm(text, 'dar') ||
      wishHasTerm(text, 'fear')) &&
    !wishHasTerm(text, 'makan') &&
    !wishHasTerm(text, 'plot') &&
    !wishHasTerm(text, '2bhk') &&
    !wishHasTerm(text, 'own house') &&
    !wishHasTerm(text, 'buy')
  ) {
    return 'protection';
  }
  if (
    best === 'land' &&
    (wishHasTerm(text, 'shanti') || wishHasTerm(text, 'शांति') || wishHasTerm(text, 'peace') || wishHasTerm(text, 'sukh')) &&
    !wishHasTerm(text, 'makan') &&
    !wishHasTerm(text, 'मकान') &&
    !wishHasTerm(text, 'plot') &&
    !wishHasTerm(text, 'own house') &&
    !wishHasTerm(text, 'buy')
  ) {
    return wishHasTerm(text, 'shanti') || wishHasTerm(text, 'शांति') || wishHasTerm(text, 'peace') ? 'peace' : 'vow';
  }
  return bestHits > 0 ? best : null;
}

export function matchSeverity(text) {
  for (const level of [4, 3, 2]) {
    if (SEVERITY_TERMS[level].some((term) => wishHasTerm(text, term))) return level;
  }
  return null;
}
