/**
 * Each tool's "how to use it": three short steps, under the tool and above its
 * longer explanation and questions (.arch/0008). They say what to type or
 * tap, in the words the tool's own labels use, and promise nothing the tool
 * does not do. The build fails on a tool with no steps.
 */
import { tools } from "./tools.ts";

type Steps = { ne: [string, string, string]; en: [string, string, string] };

export const howto: Record<string, Steps> = {
  gold: {
    en: [
      "Read today's fine gold and silver rates, per tola and per 10 grams, and how they moved since yesterday.",
      "Under What it costs, type the tola and lal you want to buy or sell.",
      "The price is at today's rate. The jeweller adds making charges and tax on top.",
    ],
    ne: [
      "आजको छापावाल सुन र चाँदीको दर, तोला र १० ग्राममा, र हिजोभन्दा कति घट्यो वा बढ्यो हेर्नुहोस्।",
      "कति पर्छ भन्ने ठाउँमा किन्ने वा बेच्ने तोला र लाल लेख्नुहोस्।",
      "मूल्य आजको दरमा हो। पसलले ज्याला र कर माथिबाट थप्छ।",
    ],
  },
  forex: {
    en: [
      "Find your currency in the table of Nepal Rastra Bank's rates for today.",
      "Under Convert, type an amount and choose its currency.",
      "Read the rupees at the buying rate (what you get for it) and the selling rate (what it costs).",
    ],
    ne: [
      "नेपाल राष्ट्र बैंकको आजको दरको तालिकामा आफ्नो मुद्रा खोज्नुहोस्।",
      "रूपान्तरणमा रकम लेख्नुहोस् र त्यसको मुद्रा छान्नुहोस्।",
      "खरिद दरमा (बेच्दा पाउने) र बिक्री दरमा (किन्दा तिर्ने) कति रुपैयाँ हुन्छ हेर्नुहोस्।",
    ],
  },
  fuel: {
    en: [
      "Read Nepal Oil Corporation's retail price for each fuel.",
      "Find the row for where you fill up: prices differ by depot group.",
      "For the cost of a trip, open Trip fuel cost.",
    ],
    ne: [
      "नेपाल आयल निगमको हरेक इन्धनको खुद्रा मूल्य हेर्नुहोस्।",
      "आफू इन्धन भर्ने ठाउँको पङ्क्ति खोज्नुहोस्: डिपो समूहअनुसार मूल्य फरक हुन्छ।",
      "यात्राको खर्च चाहिए यात्राको इन्धन खर्च खोल्नुहोस्।",
    ],
  },
  tax: {
    en: [
      "Type your yearly income in rupees.",
      "Add what you paid into EPF, CIT, SSF or a pension, and your insurance premiums, and tick the boxes that apply to you.",
      "Read the tax for the year, the tax a month, and how much each slab adds.",
    ],
    ne: [
      "वार्षिक आम्दानी रुपैयाँमा लेख्नुहोस्।",
      "सञ्चय कोष, नागरिक लगानी कोष, सामाजिक सुरक्षा कोष वा पेन्सनमा तिरेको रकम र बिमाको प्रिमियम लेख्नुहोस्, र आफूलाई लाग्ने बाकसमा चिनो लगाउनुहोस्।",
      "वर्षभरको कर, महिनाको कर र हरेक स्ल्याबले कति थप्छ हेर्नुहोस्।",
    ],
  },
  salary: {
    en: [
      "Type your monthly basic salary and your other allowances, as your contract splits them.",
      "Pick your retirement fund (SSF, or provident fund outside it), add any CIT and insurance, and tick the boxes that apply.",
      "Read your take-home pay a month and a year, and what goes into your funds.",
    ],
    ne: [
      "सम्झौताअनुसार मासिक आधारभूत तलब र अरू भत्ता लेख्नुहोस्।",
      "आफ्नो अवकाश कोष (एसएसएफ, वा त्यसबाहिर सञ्चय कोष) छान्नुहोस्, नागरिक लगानी कोष र बीमा भए लेख्नुहोस्, र लाग्ने बाकसमा चिनो लगाउनुहोस्।",
      "महिना र वर्षमा हातमा आउने तलब, र कोषमा जाने रकम हेर्नुहोस्।",
    ],
  },
  emi: {
    en: [
      "Type the loan amount in rupees.",
      "Type the yearly interest rate your bank quotes, and the years.",
      "Read the monthly instalment, the total interest, and what is still owed at the end of each year.",
    ],
    ne: [
      "ऋणको रकम रुपैयाँमा लेख्नुहोस्।",
      "बैंकले भनेको वार्षिक ब्याजदर र वर्ष लेख्नुहोस्।",
      "मासिक किस्ता, कुल ब्याज र हरेक वर्षको अन्त्यमा बाँकी ऋण हेर्नुहोस्।",
    ],
  },
  vat: {
    en: [
      "Type the amount in rupees.",
      "Choose whether it is before VAT or already includes VAT.",
      "Read the amount before VAT, the 13% VAT and the total, as a bill shows them.",
    ],
    ne: [
      "रकम रुपैयाँमा लेख्नुहोस्।",
      "त्यो रकम भ्याटबिनाको हो कि भ्याटसहितको, छान्नुहोस्।",
      "बिलमा जस्तै भ्याटअघिको रकम, १३% भ्याट र जम्मा हेर्नुहोस्।",
    ],
  },
  fd: {
    en: [
      "Type the deposit, the yearly rate your bank quotes, and the months.",
      "Choose how often the interest is paid, and whether it is added to the deposit.",
      "Read the interest, the 6% tax, and the amount you get at the end.",
    ],
    ne: [
      "निक्षेप रकम, बैंकले भनेको वार्षिक ब्याजदर र महिना लेख्नुहोस्।",
      "ब्याज कति-कति समयमा पाइन्छ, र त्यो निक्षेपमै जोडिन्छ कि जोडिँदैन, छान्नुहोस्।",
      "ब्याज, ६% कर र अन्त्यमा पाउने रकम हेर्नुहोस्।",
    ],
  },
  remit: {
    en: [
      "Choose the currency of the country you send from.",
      "Type the amount you send, or the rupees your family should get.",
      "Read the result at Nepal Rastra Bank's buying rate, then compare it with your remittance company's rate and fee.",
    ],
    ne: [
      "जुन देशबाट पठाउनुहुन्छ, त्यसको मुद्रा छान्नुहोस्।",
      "पठाउने रकम, वा परिवारले पाउनुपर्ने रुपैयाँ लेख्नुहोस्।",
      "नेपाल राष्ट्र बैंकको खरिद दरमा नतिजा हेर्नुहोस्, अनि रेमिट्यान्स कम्पनीको दर र शुल्कसँग दाँज्नुहोस्।",
    ],
  },
  share: {
    en: [
      "Type the number of shares, and the prices you bought and sold at.",
      "Choose how long you held them: 365 days or less, or more.",
      "Read the commission, SEBON fee, DP charge, capital gains tax and your profit after tax.",
    ],
    ne: [
      "सेयर सङ्ख्या, किनेको र बेचेको मूल्य लेख्नुहोस्।",
      "कति समय राख्नुभयो छान्नुहोस्: ३६५ दिन वा कम, वा त्योभन्दा बढी।",
      "कमिसन, सेबोन शुल्क, डिपी शुल्क, पुँजीगत लाभ कर र करपछिको नाफा हेर्नुहोस्।",
    ],
  },
  ipo: {
    en: [
      "For a book closure, type the price before it, the bonus and right percentages, and the right share's price.",
      "For an IPO, type the units offered to the public and the number of applicants.",
      "Read the adjusted price, and the chance of getting 10 units.",
    ],
    ne: [
      "बुक क्लोजरका लागि त्यसअघिको मूल्य, बोनस र हकप्रदको प्रतिशत, र हकप्रद सेयरको मूल्य लेख्नुहोस्।",
      "आईपीओका लागि सर्वसाधारणलाई छुट्याइएको कित्ता र आवेदक सङ्ख्या लेख्नुहोस्।",
      "समायोजित मूल्य, र १० कित्ता पर्ने सम्भावना हेर्नुहोस्।",
    ],
  },
  preeti: {
    en: [
      "Copy text that was typed in the Preeti font, from an old document or file.",
      "Paste it into the Preeti box: the Unicode appears at once.",
      "Tap Copy Unicode, and paste it wherever you need it.",
    ],
    ne: [
      "पुरानो कागजात वा फाइलबाट प्रीति फन्टमा टाइप गरिएको पाठ कपी गर्नुहोस्।",
      "प्रीतिको बाकसमा टाँस्नुहोस्: युनिकोड तुरुन्तै आउँछ।",
      "युनिकोड कपी गर्नुहोस् थिचेर चाहिएको ठाउँमा टाँस्नुहोस्।",
    ],
  },
  "unicode-to-preeti": {
    en: [
      "Type Nepali in Unicode, or paste it from a phone, a website or a Word file.",
      "Read the Preeti text in the right box: it changes as you type.",
      "Tap Copy Preeti, paste it into your document and set its font to Preeti.",
    ],
    ne: [
      "युनिकोडमा नेपाली लेख्नुहोस्, वा फोन, वेबसाइट वा वर्ड फाइलबाट टाँस्नुहोस्।",
      "दायाँको बाकसमा प्रीतिको पाठ हेर्नुहोस्: लेख्दालेख्दै बदलिन्छ।",
      "प्रीति कपी गर्नुहोस् थिचेर कागजातमा टाँस्नुहोस् र त्यसको फन्ट प्रीति राख्नुहोस्।",
    ],
  },
  unicode: {
    en: [
      "Type Nepali in Roman letters, for example namaste.",
      "It is written in Devanagari as you type. The table of letters shows what to type for each one.",
      "Tap Copy Nepali, and paste it into a message, a document or a form.",
    ],
    ne: [
      "नेपाली रोमन अक्षरमा लेख्नुहोस्, जस्तै namaste।",
      "लेख्दै जाँदा देवनागरीमा आउँछ। कुन अक्षरका लागि के लेख्ने, अक्षरको तालिकामा छ।",
      "नेपाली कपी गर्नुहोस् थिचेर सन्देश, कागजात वा फारममा टाँस्नुहोस्।",
    ],
  },
  words: {
    en: [
      "Type an amount in rupees, with paisa after the point if there are any.",
      "Read it in Nepali and in English words, in lakh and crore.",
      "Copy the words for your cheque or bill.",
    ],
    ne: [
      "रकम रुपैयाँमा लेख्नुहोस्, पैसा भए दशमलवपछि।",
      "नेपाली र अंग्रेजी अक्षरमा, लाख र करोडमा पढ्नुहोस्।",
      "चेक वा बिलका लागि शब्द कपी गर्नुहोस्।",
    ],
  },
  "nepali-date-words": {
    en: [
      "Choose the year, month and day in BS.",
      "Read the date written out in words, with its weekday.",
      "Copy it for a certificate, an application or a letter.",
    ],
    ne: [
      "वि.सं. को साल, महिना र गते छान्नुहोस्।",
      "बारसहित अक्षरमा लेखिएको मिति पढ्नुहोस्।",
      "प्रमाणपत्र, निवेदन वा चिठीका लागि कपी गर्नुहोस्।",
    ],
  },
  "nepali-numbers": {
    en: [
      "Type or paste text that has numbers in it.",
      "Its digits change between Nepali and English, and the rest of the text stays as it is.",
      "Copy the side you need.",
    ],
    ne: [
      "अङ्क भएको पाठ लेख्नुहोस् वा टाँस्नुहोस्।",
      "अङ्क नेपाली र अंग्रेजीबीच बदलिन्छन्, बाँकी पाठ जस्ताको तस्तै रहन्छ।",
      "चाहिएको पट्टिको पाठ कपी गर्नुहोस्।",
    ],
  },
  romanize: {
    en: [
      "Type or paste a name or text in Nepali.",
      "Tick Capital letter for each word if it is a name.",
      "Check the spelling against your citizenship or passport before you use it.",
    ],
    ne: [
      "नेपालीमा नाम वा पाठ लेख्नुहोस् वा टाँस्नुहोस्।",
      "नाम हो भने हरेक शब्दको पहिलो अक्षर ठूलो बनाउने बाकसमा चिनो लगाउनुहोस्।",
      "प्रयोग गर्नुअघि नागरिकता वा राहदानीको हिज्जेसँग मिलाउनुहोस्।",
    ],
  },
  photo: {
    en: [
      "Choose a photo, a JPEG or a PNG.",
      "Pick the size your form asks for, or type the width, height and largest file size in KB.",
      "Tap Download photo. Check the form's own instructions first: they come before these sizes.",
    ],
    ne: [
      "JPEG वा PNG फोटो छान्नुहोस्।",
      "फारमले मागेको साइज छान्नुहोस्, वा चौडाइ, उचाइ र KB को सीमा लेख्नुहोस्।",
      "फोटो डाउनलोड गर्नुहोस् थिच्नुहोस्। फारमको आफ्नै निर्देशन पहिले हेर्नुहोस्।",
    ],
  },
  pdf: {
    en: [
      "Choose photos or scans: each one becomes a page.",
      "Put the pages in order, turn or remove any, and choose the largest PDF size and the paper.",
      "Tap Make PDF, then Download PDF.",
    ],
    ne: [
      "फोटो वा स्क्यान छान्नुहोस्: हरेक एक पाना बन्छ।",
      "पानाहरू क्रममा मिलाउनुहोस्, घुमाउनुहोस् वा हटाउनुहोस्, र PDF को अधिकतम साइज र कागज छान्नुहोस्।",
      "PDF बनाउनुहोस् थिच्नुहोस्, अनि PDF डाउनलोड गर्नुहोस्।",
    ],
  },
  compress: {
    en: [
      "Choose one or more images.",
      "Choose the largest each file may be, and the image size (1080p unless you change it).",
      "Tap Compress, then download each image, or all of them as one ZIP.",
    ],
    ne: [
      "एक वा धेरै फोटो छान्नुहोस्।",
      "हरेक फाइल बढीमा कति ठूलो हुन सक्छ र फोटोको साइज (नबदले १०८०p) छान्नुहोस्।",
      "सानो बनाउनुहोस् थिच्नुहोस्, अनि एक-एक गरी वा सबै एउटै ZIP मा डाउनलोड गर्नुहोस्।",
    ],
  },
  "pdf-form": {
    en: [
      "Open the PDF form from your phone or computer.",
      "Type into its own boxes, or choose what to add (text, a signature, a date) and tap the page where it goes.",
      "Save the filled PDF, then print it or send it.",
    ],
    ne: [
      "फोन वा कम्प्युटरबाट PDF फारम खोल्नुहोस्।",
      "फारमकै बाकसमा लेख्नुहोस्, वा के थप्ने (पाठ, सही, मिति) छानेर पानामा जहाँ चाहिन्छ त्यहाँ थिच्नुहोस्।",
      "भरिएको PDF सेभ गर्नुहोस्, अनि छाप्नुहोस् वा पठाउनुहोस्।",
    ],
  },
  clipper: {
    en: [
      "Open this page on both devices. Each one shows its own six-letter code.",
      "On one device, type the other's code and tap Connect, or scan its QR code with the phone's camera.",
      "Once it says Connected, type or paste text, or add files, and tap Send. The other device can copy or download them.",
    ],
    ne: [
      "दुवै उपकरणमा यो पेज खोल्नुहोस्। हरेकले आफ्नै ६ अक्षरको कोड देखाउँछ।",
      "एउटा उपकरणमा अर्कोको कोड लेखेर जोड्नुहोस् थिच्नुहोस्, वा फोनको क्यामेराले त्यसको QR कोड स्क्यान गर्नुहोस्।",
      "जोडियो देखिएपछि पाठ लेख्नुहोस् वा टाँस्नुहोस्, वा फाइल थप्नुहोस्, र पठाउनुहोस् थिच्नुहोस्। अर्को उपकरणले कपी वा डाउनलोड गर्न सक्छ।",
    ],
  },
  loksewa: {
    en: [
      "Choose your exam or a subject.",
      "Answer each question: the right answer, its reason and its source show once you choose.",
      "Come back to the questions you got wrong until you get them right.",
    ],
    ne: [
      "आफ्नो परीक्षा वा विषय छान्नुहोस्।",
      "हरेक प्रश्नको उत्तर छान्नुहोस्: सही उत्तर, कारण र स्रोत देखिन्छ।",
      "गलत भएका प्रश्न सही नहुन्जेल फेरि अभ्यास गर्नुहोस्।",
    ],
  },
  license: {
    en: [
      "Choose your licence category.",
      "Take the mock test, today's 10, or practise one subject at a time.",
      "Open My mistakes and practise the questions you got wrong until you get them right.",
    ],
    ne: [
      "आफ्नो लाइसेन्सको वर्ग छान्नुहोस्।",
      "नमुना परीक्षा, आजका १०, वा एक-एक विषयको अभ्यास गर्नुहोस्।",
      "मेरा गल्ती खोलेर गलत भएका प्रश्न सही नहुन्जेल अभ्यास गर्नुहोस्।",
    ],
  },
  gpa: {
    en: [
      "Type each subject's marks in percent, as your marksheet shows them.",
      "Type its credit hours. Each subject's grade appears as you type.",
      "Read your GPA. A subject below 35% is NG, and then there is no GPA.",
    ],
    ne: [
      "हरेक विषयको अङ्क प्रतिशतमा, मार्कसिटमा जस्तै लेख्नुहोस्।",
      "क्रेडिट आवर लेख्नुहोस्। लेख्दै जाँदा हरेक विषयको ग्रेड देखिन्छ।",
      "जीपीए हेर्नुहोस्। ३५% भन्दा कम भएको विषय NG हुन्छ, र त्यसपछि जीपीए आउँदैन।",
    ],
  },
  cgpa: {
    en: [
      "Type each semester's GPA from your grade sheet.",
      "Type its credit hours. Leave the rows you do not need empty.",
      "Read your CGPA, weighted by credit hours.",
    ],
    ne: [
      "ग्रेडसिटबाट हरेक सेमेस्टरको जीपीए लेख्नुहोस्।",
      "क्रेडिट आवर लेख्नुहोस्। नचाहिने पङ्क्ति खाली छोड्नुहोस्।",
      "क्रेडिट आवरअनुसार निकालिएको सीजीपीए हेर्नुहोस्।",
    ],
  },
  land: {
    en: [
      "Type an area in any unit: ropani, aana, paisa, daam, bigha, kattha, dhur, square feet or square metres.",
      "Every other unit changes to match.",
      "Check the official area on the lalpurja before you buy or sell: this changes units, it does not measure land.",
    ],
    ne: [
      "कुनै पनि एकाइमा क्षेत्रफल लेख्नुहोस्: रोपनी, आना, पैसा, दाम, बिघा, कट्ठा, धुर, वर्ग फिट वा वर्ग मिटर।",
      "अरू सबै एकाइ मिल्ने गरी बदलिन्छन्।",
      "किनबेचअघि लालपुर्जाको आधिकारिक क्षेत्रफल हेर्नुहोस्: यसले एकाइ मात्र बदल्छ, जग्गा नाप्दैन।",
    ],
  },
  nea: {
    en: [
      "Type the units (kWh) used this month, from your meter or last bill.",
      "Choose the meter's amperes.",
      "Read the energy charge, the minimum charge, the VAT and the bill.",
    ],
    ne: [
      "मिटर वा अघिल्लो बिलबाट यो महिना खपत भएको युनिट (kWh) लेख्नुहोस्।",
      "मिटरको एम्पियर छान्नुहोस्।",
      "ऊर्जा शुल्क, न्यूनतम शुल्क, भ्याट र जम्मा बिल हेर्नुहोस्।",
    ],
  },
  "vehicle-tax": {
    en: [
      "Choose the province and the kind of vehicle.",
      "Choose what it runs on, and type its engine cc or motor watts (and its price, where asked).",
      "Read the yearly tax from the province's Finance Act.",
    ],
    ne: [
      "प्रदेश र सवारी साधनको किसिम छान्नुहोस्।",
      "के ले चल्छ छान्नुहोस्, र इन्जिनको सीसी वा मोटरको वाट (सोधिएमा मूल्य पनि) लेख्नुहोस्।",
      "प्रदेशको आर्थिक ऐनअनुसारको वार्षिक कर हेर्नुहोस्।",
    ],
  },
  "bus-fare": {
    en: [
      "Search a route by its places, for example Kathmandu Pokhara.",
      "Read the normal, deluxe and super deluxe fares for each person.",
      "If the route is not on the list, type its distance and road under By distance.",
    ],
    ne: [
      "ठाउँका नामले मार्ग खोज्नुहोस्, जस्तै काठमाडौं पोखरा।",
      "प्रतिव्यक्ति नर्मल, डिलक्स र सुपर डिलक्स भाडा हेर्नुहोस्।",
      "मार्ग सूचीमा छैन भने दूरीअनुसारमा दूरी र सडक लेख्नुहोस्।",
    ],
  },
  "fuel-cost": {
    en: [
      "Type the distance in km and your vehicle's mileage in km per litre.",
      "Choose the fuel and where you fill up, and tick There and back for a return trip.",
      "Read the litres and the cost at today's price.",
    ],
    ne: [
      "दूरी किलोमिटरमा र सवारीको माइलेज प्रतिलिटर किलोमिटरमा लेख्नुहोस्।",
      "इन्धन र भर्ने ठाउँ छान्नुहोस्, र फर्कने यात्रा भए जाने-आउने बाकसमा चिनो लगाउनुहोस्।",
      "आजको मूल्यमा कति लिटर र कति खर्च हुन्छ हेर्नुहोस्।",
    ],
  },
  time: {
    en: [
      "Find the country or city in the table.",
      "Read its time now, and how far it is ahead of or behind Nepal.",
      "Summer clock changes abroad are already counted.",
    ],
    ne: [
      "तालिकामा देश वा सहर खोज्नुहोस्।",
      "त्यहाँको अहिलेको समय, र नेपालभन्दा कति अगाडि वा पछाडि छ हेर्नुहोस्।",
      "विदेशमा गर्मीमा घडी सारिने कुरा पनि हिसाबमा छ।",
    ],
  },
  units: {
    en: [
      "Type an amount in any box: a weight such as tola, lal or dharni, or grain by volume such as mana, pathi or muri.",
      "The other boxes change to match.",
      "The table of units shows every one at a glance.",
    ],
    ne: [
      "कुनै पनि बाकसमा मात्रा लेख्नुहोस्: तौल जस्तै तोला, लाल वा धार्नी, वा अन्नको नाप जस्तै माना, पाथी वा मुरी।",
      "अरू बाकस मिल्ने गरी बदलिन्छन्।",
      "एकाइको तालिकामा सबै एकाइ एकैपटक हेर्न सकिन्छ।",
    ],
  },
  bmi: {
    en: [
      "Type your weight in kg.",
      "Type your height in feet and inches, or in cm.",
      "Read your BMI, what it means, and the healthy weight for your height.",
    ],
    ne: [
      "आफ्नो तौल किलोमा लेख्नुहोस्।",
      "उचाइ फिट र इन्चमा, वा सेन्टिमिटरमा लेख्नुहोस्।",
      "बीएमआई, त्यसको अर्थ र आफ्नो उचाइका लागि स्वस्थ तौल हेर्नुहोस्।",
    ],
  },
  ics: {
    en: [
      "Write what the event is, then type its BS date or pick it. Tick more than one day for leave.",
      "Add as many as you need. They stay on this device and show on the calendar here.",
      "Download or share the .ics file and open it in Google Calendar, Outlook or your phone, or send colleagues the link.",
    ],
    ne: [
      "कार्यक्रम के हो लेख्नुहोस्, अनि वि.सं. मिति लेख्नुहोस् वा छान्नुहोस्। छुट्टीका लागि एक दिनभन्दा बढीमा चिनो लगाउनुहोस्।",
      "चाहिए जति थप्नुहोस्। यी यही उपकरणमा रहन्छन् र यहाँको पात्रोमा देखिन्छन्।",
      ".ics फाइल डाउनलोड वा सेयर गरेर गुगल क्यालेन्डर, आउटलुक वा फोनमा खोल्नुहोस्, वा सहकर्मीलाई लिंक पठाउनुहोस्।",
    ],
  },
  "phone-numbers": {
    en: [
      "Type a service, place or number in the search box, or tap a category.",
      "Tap a number to call it from your phone, or tap Copy to paste it elsewhere.",
      "In an emergency call Police 100, Fire 101 or Ambulance 102 first.",
    ],
    ne: [
      "खोज बाकसमा सेवा, ठाउँ वा नम्बर लेख्नुहोस्, वा कुनै समूह छान्नुहोस्।",
      "फोनबाट गर्न नम्बरमा थिच्नुहोस्, वा अन्यत्र टाँस्न कपी थिच्नुहोस्।",
      "आपत्मा पहिले प्रहरी १००, दमकल १०१ वा एम्बुलेन्स १०२ मा फोन गर्नुहोस्।",
    ],
  },
  alerts: {
    en: [
      "Read the warnings in force at the top: flood, rain and road warnings.",
      "Scroll down for recent incidents across the country.",
      "In an emergency call Police 100, Fire 101 or Ambulance 102, and follow your local administration.",
    ],
    ne: [
      "माथि लागू भइरहेका चेतावनी पढ्नुहोस्: बाढी, वर्षा र सडकका।",
      "तल देशभरका हालका घटना हेर्नुहोस्।",
      "आपत्मा प्रहरी १००, दमकल १०१ वा एम्बुलेन्स १०२ मा फोन गर्नुहोस्, र स्थानीय प्रशासनको निर्देशन मान्नुहोस्।",
    ],
  },
  saait: {
    en: [
      "Read the next wedding and bratabandha saait at the top.",
      "Scroll down for every day of the year, month by month, with its weekday and AD date. Days already past are greyed.",
      "Tap a day to open it in the calendar, with its tithi and festivals.",
    ],
    ne: [
      "माथि अर्को विवाह र व्रतबन्धको साइत हेर्नुहोस्।",
      "तल वर्षभरिका सबै दिन, महिनाअनुसार, बार र अंग्रेजी मितिसहित हेर्नुहोस्। बितिसकेका दिन धमिला देखिन्छन्।",
      "तिथि र चाडपर्वसहित पात्रोमा हेर्न कुनै दिनमा थिच्नुहोस्।",
    ],
  },
  kundali: {
    en: [
      "Choose BS or AD, and type the birth date.",
      "Type the birth time and choose the birth district.",
      "Tap Make the kundali, and read the lagna, rashi, nakshatra and dasha dates. It is a trial: ask a jyotishi before big decisions.",
    ],
    ne: [
      "वि.सं. वा ई.सं. छानेर जन्म मिति लेख्नुहोस्।",
      "जन्म समय लेख्नुहोस् र जन्म जिल्ला छान्नुहोस्।",
      "कुण्डली बनाउनुहोस् थिचेर लग्न, राशि, नक्षत्र र दशा हेर्नुहोस्। यो परीक्षण संस्करण हो: ठूला निर्णयअघि ज्योतिषीलाई सोध्नुहोस्।",
    ],
  },
};

for (const t of tools) if (!howto[t.slug]) throw new Error(`howto: no steps for "${t.slug}"`);
