import type { AppLang } from '../types/trading';

export const TRANSLATIONS: Record<string, Record<AppLang, string>> = {
  app_title: {
    ta: 'எளிய ஆட்டோ டிரேடிங்',
    en: 'Easy Auto Trading',
    hi: 'आसान ऑटो ट्रेडिंग',
  },
  demo_badge: {
    ta: 'பாதுகாப்பு பயிற்சி முறை (Demo)',
    en: 'Safe Practice Mode (Demo)',
    hi: 'सुरक्षित अभ्यास मोड (Demo)',
  },
  demo_subtext: {
    ta: 'உண்மையான பணம் ஆபத்தில் இல்லை · 2% Stop-Loss & 4% லாப இலக்கு பாதுகாப்பு',
    en: 'No real money at risk · Mandatory 2% Stop-Loss & 4% Profit Target',
    hi: 'असली पैसे का कोई जोखिम नहीं · अनिवार्य 2% स्टॉप-लॉस और 4% लाभ लक्ष्य',
  },
  wallet_label: {
    ta: 'தற்போதைய இருப்பு',
    en: 'Current Balance',
    hi: 'वर्तमान बैलेंस',
  },
  daily_profit: {
    ta: 'இன்றைய லாபம் / நஷ்டம்',
    en: "Today's Profit / Loss",
    hi: 'आज का लाभ / हानि',
  },
  choose_budget: {
    ta: 'முதலீட்டுத் தொகையைத் தேர்ந்தெடுக்கவும்',
    en: 'Select Investment Budget',
    hi: 'निवेश राशि चुनें',
  },
  quick_add_label: {
    ta: 'கூடுதல் தொகை சேர் (அதிகபட்சம் ₹1,00,000)',
    en: 'Add Capital (Max ₹1,00,000)',
    hi: 'अतिरिक्त राशि जोड़ें (अधिकतम ₹1,00,000)',
  },
  custom_amount_placeholder: {
    ta: 'தொகை உள்ளிடவும் (எ.கா. 2500)',
    en: 'Enter amount (e.g. 2500)',
    hi: 'राशि दर्ज करें (जैसे 2500)',
  },
  add_amount: {
    ta: 'சேர்',
    en: 'Add',
    hi: 'जोड़ें',
  },
  max_limit_reached: {
    ta: 'அதிகபட்ச வரம்பு ₹1,00,000 எட்டப்பட்டது',
    en: 'Maximum limit ₹1,00,000 reached',
    hi: 'अधिकतम सीमा ₹1,00,000 पूरी हो गई',
  },
  budget_locked_hint: {
    ta: 'முதலீட்டை மாற்ற ஆட்டோ டிரேடை நிறுத்தவும்',
    en: 'Stop auto trading to switch budget',
    hi: 'बजट बदलने के लिए ऑटो ट्रेड रोकें',
  },
  reset_capital: {
    ta: 'மூலதனத்தை மீட்டமை',
    en: 'Reset Capital',
    hi: 'बैलेंस रीसेट करें',
  },
  start_bot: {
    ta: 'ஆட்டோ டிரேட் தொடங்கு',
    en: 'Start Auto Trade',
    hi: 'ऑटो ट्रेड शुरू करें',
  },
  stop_bot: {
    ta: 'ஆட்டோ டிரேட் நிறுத்து',
    en: 'Stop Auto Trade',
    hi: 'ऑटो ट्रेड रोकें',
  },
  status_idle: {
    ta: 'தயார் நிலையில் உள்ளது. தொடங்க பட்டனை அழுத்தவும்.',
    en: 'Ready. Press Start to let the system trade safely.',
    hi: 'तैयार है। सुरक्षित ट्रेड शुरू करने के लिए बटन दबाएं।',
  },
  status_scanning: {
    ta: 'சந்தை தரவுகளை ஆய்வு செய்கிறது... பாதுகாப்பான பங்கைத் தேடுகிறது.',
    en: 'Analyzing live market data... Finding safe entry.',
    hi: 'बाज़ार डेटा का विश्लेषण हो रहा है... सुरक्षित शेयर खोजा जा रहा है।',
  },
  status_holding: {
    ta: 'பங்கு வாங்கப்பட்டது! Stop-Loss பாதுகாப்பு இயக்கத்தில் உள்ளது.',
    en: 'Stock bought! Auto Stop-Loss protection is active.',
    hi: 'शेयर खरीदा गया! ऑटो स्टॉप-लॉस सुरक्षा चालू है।',
  },
  active_trade: {
    ta: 'நடப்பில் உள்ள ஆட்டோ வர்த்தகம்',
    en: 'Active Auto Trade',
    hi: 'चालू ऑटो ट्रेड',
  },
  no_active_trade_title: {
    ta: 'நடப்பில் வர்த்தகம் எதுவும் இல்லை',
    en: 'No Active Position',
    hi: 'कोई चालू ट्रेड नहीं है',
  },
  no_active_trade_desc: {
    ta: 'ஆட்டோ டிரேட் தொடங்கியதும், பாதுகாப்பான பங்கு (Score ≥ 65) தானாகவே வாங்கப்படும்.',
    en: 'Once started, the scanner automatically buys the strongest safe stock (Score ≥ 65) with 2% Stop-Loss and 4% Target.',
    hi: 'शुरू करने के बाद, स्कैनर 2% स्टॉप-लॉस और 4% लक्ष्य के साथ सबसे मजबूत सुरक्षित शेयर (स्कोर ≥ 65) खुद खरीदेगा।',
  },
  buy_price: {
    ta: 'வாங்கிய விலை',
    en: 'Buy Price',
    hi: 'खरीद मूल्य',
  },
  live_price: {
    ta: 'தற்போதைய விலை',
    en: 'Live Price',
    hi: 'वर्तमान मूल्य',
  },
  invested_label: {
    ta: 'முதலீடு',
    en: 'Invested',
    hi: 'निवेश',
  },
  stop_loss: {
    ta: 'ஆட்டோ Stop-Loss (2%)',
    en: 'Auto Stop-Loss (2%)',
    hi: 'ऑटो स्टॉप-लॉस (2%)',
  },
  target: {
    ta: 'லாப இலக்கு (4%)',
    en: 'Profit Target (4%)',
    hi: 'लाभ लक्ष्य (4%)',
  },
  exit_now: {
    ta: 'இப்போதே விற்கவும்',
    en: 'Exit Position',
    hi: 'अभी बेचें',
  },
  ai_scanner: {
    ta: 'தானியங்கி சந்தை ஆய்வு (Auto Scanner)',
    en: 'Auto Market Data Scanner',
    hi: 'ऑटो मार्केट डेटा स्कैनर',
  },
  scanner_subtitle: {
    ta: '432 நம்பகமான லாபகரமான NSE பங்குகளின் விலை மற்றும் வேக மதிப்பீடு தானாக புதுப்பிக்கப்படும்',
    en: '432 trustworthy profitable NSE stocks & ETFs evaluated automatically in real time',
    hi: '432 भरोसेमंद और मुनाफे वाले NSE शेयरों का स्वतः लाइव विश्लेषण',
  },
  scanner_search_placeholder: {
    ta: 'பங்கு அல்லது துறையைத் தேடு (எ.கா. HDFCBANK, Banking)',
    en: 'Search stock or sector (e.g. HDFCBANK, Banking)',
    hi: 'शेयर या सेक्टर खोजें (जैसे HDFCBANK, Banking)',
  },
  scanner_no_match: {
    ta: 'தேடலுக்குப் பொருந்தும் பங்குகள் எதுவும் இல்லை.',
    en: 'No matching stocks found.',
    hi: 'कोई मिलता-जुलता शेयर नहीं मिला।',
  },
  filter_all: {
    ta: 'அனைத்தும்',
    en: 'All',
    hi: 'सभी',
  },
  safe_buy: {
    ta: 'வாங்கலாம்',
    en: 'Safe to Buy',
    hi: 'खरीद सकते हैं',
  },
  avoid: {
    ta: 'தவிர்க்கவும்',
    en: 'Avoid',
    hi: 'बचें (Avoid)',
  },
  col_stock: {
    ta: 'பங்கு',
    en: 'Stock',
    hi: 'शेयर',
  },
  col_price: {
    ta: 'விலை',
    en: 'Price',
    hi: 'मूल्य',
  },
  col_trend: {
    ta: 'போக்கு',
    en: 'Trend',
    hi: 'रुझान',
  },
  col_momentum: {
    ta: 'வேகம்',
    en: 'Momentum',
    hi: 'मोमेंटम',
  },
  col_signal: {
    ta: 'நிலை',
    en: 'Signal',
    hi: 'संकेत',
  },
  holding_tag: {
    ta: 'கையில் உள்ளது',
    en: 'Holding',
    hi: 'होल्डिंग',
  },
  history_title: {
    ta: 'முடிந்த வர்த்தகங்கள்',
    en: 'Completed Auto Trades',
    hi: 'पूर्ण हुए ऑटो ट्रेड',
  },
  no_history: {
    ta: 'இன்னும் வர்த்தகங்கள் முடியவில்லை.',
    en: 'No completed trades yet.',
    hi: 'अभी तक कोई ट्रेड पूरा नहीं हुआ है।',
  },
  no_history_hint: {
    ta: 'லாப இலக்கு (4%) அல்லது Stop-Loss (2%) எட்டியதும் வர்த்தக விவரங்கள் இங்கே பதிவாகும்.',
    en: 'Trade records will appear here automatically once a position hits its 4% Profit Target or 2% Stop-Loss.',
    hi: 'जैसे ही कोई ट्रेड 4% लक्ष्य या 2% स्टॉप-लॉस पर बंद होगा, उसका विवरण यहाँ दिखेगा।',
  },
  reason_target: {
    ta: 'லாப இலக்கு எட்டியதால் விற்கப்பட்டது',
    en: 'Sold automatically at Profit Target',
    hi: 'लाभ लक्ष्य पूरा होने पर ऑटो बेचा गया',
  },
  reason_trailing_profit: {
    ta: 'உச்ச விலையிலிருந்து 1% சரிந்ததால் டிரெய்லிங் லாபத்தில் விற்கப்பட்டது',
    en: 'Sold automatically on 1% pullback from Peak Price (Trailing Profit)',
    hi: 'उच्चतम मूल्य से 1% गिरने पर ट्रेलिंग लाभ पर ऑटो बेचा गया',
  },
  reason_stoploss: {
    ta: 'நஷ்டத்தைத் தடுக்க Stop-Loss மூலம் விற்கப்பட்டது',
    en: 'Sold automatically by Stop-Loss safety',
    hi: 'नुकसान रोकने के लिए स्टॉप-लॉस से बेचा गया',
  },
  reason_manual: {
    ta: 'பயனர் மூலம் விற்கப்பட்டது',
    en: 'Closed manually by user',
    hi: 'उपयोगकर्ता द्वारा बंद किया गया',
  },
  trades_count: {
    ta: 'வர்த்தகங்கள்',
    en: 'Trades',
    hi: 'ट्रेड्स',
  },
  win_rate: {
    ta: 'வெற்றி விகிதம்',
    en: 'Win Rate',
    hi: 'जीत दर',
  },
  tab_trade: {
    ta: 'ஆட்டோ டிரேட்',
    en: 'Auto Trade',
    hi: 'ऑटो ट्रेड',
  },
  tab_learn: {
    ta: 'கற்றுக்கொள்',
    en: 'Learn',
    hi: 'सीखें',
  },
  learn_title: {
    ta: 'எளிமையாகப் புரிந்துகொள்ளுங்கள்',
    en: 'Simple Beginner Guide',
    hi: 'आसान भाषा में समझें',
  },
  learn_intro: {
    ta: 'சிறிய முதலீட்டில் (₹100 / ₹500) பாதுகாப்பாக தானியங்கி வர்த்தகம் எவ்வாறு செயல்படுகிறது என்பதை அறிக.',
    en: 'Understand how automated intraday scanning, 2% Stop-Loss ceilings, and SEBI-registered broker connections protect small-capital beginners.',
    hi: 'जानें कि छोटे बजट (₹100 / ₹500) में ऑटो स्कैनर, 2% स्टॉप-लॉस और SEBI पंजीकृत ब्रोकर API आपकी पूंजी की रक्षा कैसे करते हैं।',
  },
  learn_1_t: {
    ta: '1. தானியங்கி வர்த்தகம் என்றால் என்ன?',
    en: '1. How does Auto Trading work?',
    hi: '1. ऑटो ट्रेडिंग कैसे काम करती है?',
  },
  learn_1_d: {
    ta: 'நீங்கள் எந்தக் கட்டளையும் கொடுக்கத் தேவையில்லை. மென்பொருள் தானாகவே பங்கு சந்தை தரவுகளை ஆராய்ந்து, லாபம் தரக்கூடிய பாதுகாப்பான பங்கை மட்டும் வாங்கி விற்கும்.',
    en: 'You do not need to give manual buy/sell commands. The system analyzes market momentum automatically and trades only high-probability stocks.',
    hi: 'आपको कोई मैनुअल आदेश देने की ज़रूरत नहीं है। सिस्टम खुद बाज़ार डेटा का विश्लेषण करता है और सुरक्षित शेयर खरीदता व बेचता है।',
  },
  learn_2_t: {
    ta: '2. Stop-Loss உங்கள் பணத்தை எப்படி பாதுகாக்கிறது?',
    en: '2. How does Stop-Loss protect your money?',
    hi: '2. स्टॉप-लॉस आपके पैसे की सुरक्षा कैसे करता है?',
  },
  learn_2_d: {
    ta: 'பங்கு விலை எதிர்பாராமல் 2% கீழே சென்றால், ஆப் தானாகவே அதை விற்றுவிடும். இதனால் உங்கள் முழு முதலீடும் பாதுகாப்பாக இருக்கும்.',
    en: 'If a stock drops by 2%, the app immediately sells it automatically so your capital never suffers a big loss.',
    hi: 'यदि शेयर की कीमत 2% गिरती है, तो ऐप तुरंत उसे बेच देता है ताकि आपकी पूंजी सुरक्षित रहे।',
  },
  learn_3_t: {
    ta: '3. உண்மையான பணத்தில் டிரேட் செய்வது எப்படி?',
    en: '3. How to trade with real money?',
    hi: '3. असली पैसे से ट्रेड कैसे करें?',
  },
  learn_3_d: {
    ta: 'இது பாதுகாப்பாகக் கற்றுக்கொள்வதற்கான மாதிரி செயலி. உண்மையான பணத்தில் டிரேட் செய்ய SEBI அனுமதி பெற்ற தரகர் கணக்கை (Broker API) இணைக்க வேண்டும்.',
    en: 'This screen runs in safe practice mode. For live market trading, connect a SEBI-registered Broker API (such as Zerodha Kite Connect, Upstox API, or Angel One SmartAPI).',
    hi: 'यह सुरक्षित अभ्यास मोड है। असली बाज़ार में ट्रेड करने के लिए SEBI पंजीकृत ब्रोकर API (जैसे Zerodha Kite Connect, Upstox या Angel One SmartAPI) जोड़ना आवश्यक है।',
  },
  calc_title: {
    ta: 'பாதுகாப்பு கணிப்பான் (2% Stop-Loss & 4% இலக்கு)',
    en: 'Protection Calculator (2% Stop-Loss & 4% Target)',
    hi: 'सुरक्षा कैलकुलेटर (2% स्टॉप-लॉस और 4% लक्ष्य)',
  },
  calc_subtitle: {
    ta: 'முதலீட்டுத் தொகையைத் தேர்ந்தெடுத்து, அதிகபட்ச நஷ்டம் மற்றும் இலக்கு லாபத்தை உடனே கணக்கிடுங்கள்.',
    en: 'Select a sample investment amount to see how the 1:2 risk-to-reward ceiling protects your capital.',
    hi: 'अपनी पूंजी चुनें और तुरंत देखें कि 1:2 रिस्क-रिवार्ड सीमा आपके पैसे को कैसे सुरक्षित रखती है।',
  },
  calc_capital: {
    ta: 'மாதிரி முதலீடு',
    en: 'Sample Capital',
    hi: 'नमूना पूंजी',
  },
  calc_max_loss: {
    ta: 'அதிகபட்ச நஷ்ட வரம்பு (-2%)',
    en: 'Max Protected Loss (-2%)',
    hi: 'अधिकतम हानि सीमा (-2%)',
  },
  calc_target_gain: {
    ta: 'இலக்கு லாபம் (+4%)',
    en: 'Target Profit (+4%)',
    hi: 'लक्ष्य लाभ (+4%)',
  },
  calc_safe_balance: {
    ta: 'Stop-Loss பின் மீதமுள்ள தொகை',
    en: 'Capital Remaining After Stop-Loss',
    hi: 'स्टॉप-लॉस के बाद सुरक्षित पूंजी',
  },
  broker_arch_title: {
    ta: 'SEBI அங்கீகரிக்கப்பட்ட தரகர் இணைப்பு அமைப்பு',
    en: 'SEBI-Registered Broker API Readiness',
    hi: 'SEBI पंजीकृत ब्रोकर API संरचना',
  },
  broker_arch_desc: {
    ta: 'பயிற்சி முறையிலிருந்து நேரடி பங்குச் சந்தைக்கு மாறும்போது, தரகர் REST & WebSocket API-களை இணைக்கலாம்.',
    en: 'Designed with clean market-feed decoupling so paper-trade ticks can transition to live REST & WebSocket execution.',
    hi: 'सिमुलेशन से लाइव मार्केट में जाने के लिए मानक ब्रोकर REST और WebSocket API के साथ तैयार संरचना।',
  },
  start_practicing: {
    ta: 'ஆட்டோ டிரேட் பயிற்சிக்குச் செல்லவும்',
    en: 'Go to Auto Trade Simulator',
    hi: 'ऑटो ट्रेड सिम्युलेटर पर जाएं',
  },
  install_app: {
    ta: 'மொபைல் ஆப் / APK',
    en: 'Install App / APK',
    hi: 'ऐप / APK डाउनलोड',
  },
  install_completed_badge: {
    ta: 'ஆப் நிறுவப்பட்டது',
    en: 'App Installed',
    hi: 'ऐप इंस्टॉल हो गया',
  },
  install_download_apk_btn: {
    ta: 'நேரடி APK டவுன்லோட் (.apk)',
    en: 'Download Direct APK (.apk)',
    hi: 'सीधा APK डाउनलोड करें (.apk)',
  },
  install_iframe_hint: {
    ta: 'நீங்கள் தற்போது Preview திரைக்குள் இருக்கிறீர்கள். நேரடியாக Chrome பிரவுசரில் திறந்தால், உண்மையான ஆண்ட்ராய்டு ஆப்பாக (WebAPK) போனில் உடனே நிறுவப்படும்:',
    en: 'You are viewing inside an embedded preview. Open the standalone link in Chrome / Safari below to install the real app directly onto your phone:',
    hi: 'आप अभी एम्बेडेड प्रिव्यू में हैं। असली ऐप सीधे फोन में इंस्टॉल करने के लिए नीचे ब्राउज़र में खोलें:',
  },
  install_open_browser_btn: {
    ta: 'Chrome-இல் திறந்து உடனே நிறுவு',
    en: 'Open in Chrome to Install App',
    hi: 'ऐप इंस्टॉल करने के लिए Chrome में खोलें',
  },
  install_guide_title: {
    ta: 'அசல் மொபைல் ஆப் / APK நிறுவுவது எப்படி?',
    en: 'Install Real Mobile App / APK',
    hi: 'असली मोबाइल ऐप / APK कैसे इंस्टॉल करें?',
  },
  install_guide_android: {
    ta: '1. உடனடி அசல் ஆப் (WebAPK): Android Chrome-இல் திறந்து "Install App" அழுத்தினால், போனின் App Drawer மற்றும் Settings-இல் உண்மையான ஆண்ட்ராய்டு ஆப்பாக முழுத் திரையில் (Offline ஆதரவுடன்) நிறுவப்படும்.',
    en: '1. Instant Native WebAPK: Open in Android Chrome and tap "Install App" to install it as a real standalone Android app in your App Drawer and Home Screen (with offline caching).',
    hi: '1. तुरंत असली ऐप (WebAPK): Android Chrome में खोलकर "Install App" दबाएं — यह होम स्क्रीन और ऐप ड्रॉअर में असली स्टैंडअलोन ऐप की तरह इंस्टॉल होगा।',
  },
  install_guide_apk: {
    ta: 'போலி APK ஃபைலைத் தருவது பாதுகாப்பானதல்ல. இந்த வெப் சர்வரில் Android Compiler (Java/Gradle/SDK) இல்லாததால், கீழே உள்ள PWABuilder பட்டன் மூலம் Publish செய்த URL-ஐ கொடுத்து 2 நிமிடத்தில் 100% ஒரிஜினல் Signed .apk ஃபைலை இலவசமாக உருவாக்கி போனில் டவுன்லோட் செய்யலாம்.',
    en: 'To ensure authenticity, this web server never serves a fake .apk file. Because Android build tools (JDK/SDK/Gradle) run outside web sandboxes, tap the PWABuilder button below with your published public URL to generate and download a 100% real signed Android .apk in ~2 minutes.',
    hi: 'असली और सुरक्षित अनुभव के लिए यहाँ नकली .apk फ़ाइल नहीं दी जाती। चूंकि Android SDK/Gradle वेब सैंडबॉक्स में नहीं होते, नीचे PWABuilder बटन से अपने पब्लिश्ड URL द्वारा 2 मिनट में 100% असली Signed .apk बनाकर डाउनलोड करें।',
  },
  install_apk_section_title: {
    ta: '2. தனி .apk ஃபைல் வேண்டுமா? (Pure Android APK)',
    en: '2. Need a Standalone .apk File? (PWABuilder)',
    hi: '2. क्या आपको अलग .apk फ़ाइल चाहिए? (PWABuilder)',
  },
  install_apk_builder_btn: {
    ta: 'அசல் .apk ஃபைல் உருவாக்கு (PWABuilder)',
    en: 'Generate Pure Signed .apk (PWABuilder)',
    hi: 'असली .apk फ़ाइल बनाएं (PWABuilder)',
  },
  install_copy_url_btn: {
    ta: 'URL நகலெடு',
    en: 'Copy URL',
    hi: 'URL कॉपी करें',
  },
  install_copied_url_btn: {
    ta: 'நகலெடுக்கப்பட்டது',
    en: 'Copied',
    hi: 'कॉपी हो गया',
  },
  install_apk_steps: {
    ta: 'குறிப்பு: Preview URL-க்கு Google Login தேவைப்படும்; எனவே மேலே உள்ள Publish பட்டன் மூலம் முதலில் பொது HTTPS URL எடுத்து, அதை PWABuilder-இல் Package for Stores → Android → Generate Package → Download .apk செய்யவும்.',
    en: 'Tip: Private preview URLs require login. Publish the app first to get a public HTTPS URL, then paste it in PWABuilder → Package for Stores → Android → Download .apk.',
    hi: 'टिप: प्रीव्यू URL के लिए लॉगिन ज़रूरी है। पहले ऐप को Publish करके पब्लिक HTTPS URL लें, फिर PWABuilder → Package for Stores → Android → Download .apk करें।',
  },
  install_guide_ios: {
    ta: 'iPhone / iPad Safari பிரவுசரில் கீழே உள்ள Share (↑) பட்டனை அழுத்தி "Add to Home Screen" என்பதைத் தேர்ந்தெடுக்கவும்.',
    en: 'Tap the Share button in Safari on iPhone/iPad and choose "Add to Home Screen" to install this app.',
    hi: 'iPhone/iPad Safari में Share बटन दबाएं और "Add to Home Screen" चुनें।',
  },
  offline_mode_banner: {
    ta: 'இணைய இணைப்பு இல்லை — Offline Mode (சேமிக்கப்பட்ட தரவு பயன்படுகிறது)',
    en: 'Offline Mode — Cached app data is active',
    hi: 'ऑफ़लाइन मोड — सेव किया गया डेटा चल रहा है',
  },
  close_label: {
    ta: 'மூடு',
    en: 'Close',
    hi: 'बंद करें',
  },
  mode_live: {
    ta: 'நேரலை வர்த்தகம் (Broker API)',
    en: 'Live Trading (Broker API)',
    hi: 'लाइव ट्रेडिंग (Broker API)',
  },
  mode_demo: {
    ta: 'பயிற்சி முறை (Demo)',
    en: 'Practice Mode (Demo)',
    hi: 'अभ्यास मोड (Demo)',
  },
  broker_panel_title: {
    ta: 'அனைத்து தரகர் கணக்கு இணைப்பு (Universal Broker API)',
    en: 'Universal Broker API Connect',
    hi: 'यूनिवर्सल ब्रोकर API कनेक्शन',
  },
  broker_panel_subtitle: {
    ta: 'Angel One, Zerodha, Groww, Upstox, Dhan அல்லது எந்த டிரேடிங் செயலியின் API Key & Secret மூலமும் இணைக்கலாம்.',
    en: 'Connect Angel One, Zerodha, Groww, Upstox, Dhan, or any trading broker using its official API Key & Secret.',
    hi: 'Angel One, Zerodha, Groww, Upstox, Dhan या किसी भी ट्रेडिंग ऐप के API Key और Secret से कनेक्ट करें।',
  },
  broker_select_label: {
    ta: 'உங்கள் தரகர் செயலியைத் தேர்ந்தெடுக்கவும்',
    en: 'Select your broker app',
    hi: 'अपना ब्रोकर ऐप चुनें',
  },
  broker_connect_prefix: {
    ta: 'இணை:',
    en: 'Connect',
    hi: 'कनेक्ट:',
  },
  broker_connected_as: {
    ta: 'இணைக்கப்பட்டுள்ளது',
    en: 'Connected',
    hi: 'जुड़ा हुआ है',
  },
  broker_connecting: {
    ta: 'இணைக்கிறது...',
    en: 'Connecting...',
    hi: 'कनेक्ट हो रहा है...',
  },
  broker_disconnect_btn: {
    ta: 'துண்டிக்கவும்',
    en: 'Disconnect',
    hi: 'डिस्कनेक्ट करें',
  },
  broker_api_keys_heading: {
    ta: 'API Key & API Secret அமைப்பு',
    en: 'API Key & API Secret Setup',
    hi: 'API Key और API Secret सेटअप',
  },
  broker_secrets_instruction: {
    ta: 'பாதுகாப்பிற்காக உங்கள் தரகரின் API Key மற்றும் API Secret-ஐ AI Studio → Settings → Secrets பகுதியில் கீழே உள்ள பெயர்களில் சேர்க்கவும். கீ-கள் சர்வரில் மட்டுமே பாதுகாப்பாக இருக்கும்.',
    en: 'For security, add your broker API Key and API Secret in AI Studio → Settings → Secrets using the exact variable names below. Keys stay strictly on the server.',
    hi: 'सुरक्षा के लिए अपने ब्रोकर की API Key और API Secret को नीचे दिए गए नामों से AI Studio → Settings → Secrets में जोड़ें। कुंजियाँ केवल सर्वर पर सुरक्षित रहती हैं।',
  },
  broker_ready_label: {
    ta: 'கீ தயார்',
    en: 'Keys Ready',
    hi: 'कुंजी तैयार',
  },
  broker_needs_keys_label: {
    ta: 'Secrets-இல் API Key சேர்க்கவும்',
    en: 'Add Keys in Secrets',
    hi: 'Secrets में Key जोड़ें',
  },
  broker_api_portal: {
    ta: 'API போர்டல்',
    en: 'API Portal',
    hi: 'API पोर्टल',
  },
  broker_redirect_label: {
    ta: 'தரகர் Developer Console-இல் சேர்க்க வேண்டிய Redirect URL',
    en: 'Redirect URL for Broker Developer Console',
    hi: 'ब्रोकर Developer Console के लिए Redirect URL',
  },
  copy_url: {
    ta: 'நகலெடு',
    en: 'Copy',
    hi: 'कॉपी',
  },
  copied_url: {
    ta: 'நகலெடுக்கப்பட்டது',
    en: 'Copied',
    hi: 'कॉपी हो गया',
  },
  broker_popup_blocked: {
    ta: 'உங்கள் பிரவுசரில் Popups அனுமதியை இயக்கி மீண்டும் முயற்சிக்கவும்.',
    en: 'Please allow popups for this site to sign in with your broker.',
    hi: 'अपने ब्रोकर से लॉगिन करने के लिए कृपया ब्राउज़र में Popups की अनुमति दें।',
  },
  broker_live_confirm_label: {
    ta: 'நேரலை NSE MIS ஆர்டர்களை (Stop-Loss பாதுகாப்புடன்) எனது இணைக்கப்பட்ட தரகர் கணக்கில் இயக்க சம்மதிக்கிறேன்',
    en: 'I confirm placing real NSE MIS orders with Stop-Loss protection on my connected broker account',
    hi: 'मैं अपने जुड़े हुए ब्रोकर खाते में स्टॉप-लॉस सुरक्षा के साथ असली NSE MIS ऑर्डर लगाने की पुष्टि करता हूँ',
  },
  broker_start_live: {
    ta: 'நேரலை ஆட்டோ டிரேட் தொடங்கு',
    en: 'Start Live Auto Trade',
    hi: 'लाइव ऑटो ट्रेड शुरू करें',
  },
  broker_stop_live: {
    ta: 'நேரலை ஆட்டோ டிரேட் நிறுத்து',
    en: 'Stop Live Auto Trade',
    hi: 'लाइव ऑटो ट्रेड रोकें',
  },
  broker_live_subtext: {
    ta: 'உண்மையான NSE ஆர்டர்கள் · Angel One, Zerodha, Groww, Upstox, Dhan & எந்த தரகர் API-யும்',
    en: 'Real NSE orders · Supports Angel One, Zerodha, Groww, Upstox, Dhan & custom broker APIs',
    hi: 'असली NSE ऑर्डर · Angel One, Zerodha, Groww, Upstox, Dhan और किसी भी ब्रोकर API के साथ',
  },
  broker_connect_first: {
    ta: 'நேரலை வர்த்தகத்தைத் தொடங்க முதலில் மேலே உங்கள் தரகர் கணக்கை இணைக்கவும்.',
    en: 'Connect your broker account above to enable live trading.',
    hi: 'लाइव ट्रेडिंग शुरू करने के लिए पहले ऊपर अपना ब्रोकर खाता जोड़ें।',
  },
  broker_sync_portfolio: {
    ta: 'தரவைப் புதுப்பி',
    en: 'Refresh Account',
    hi: 'डेटा रीफ़्रेश करें',
  },
  tab_settings: {
    ta: 'அமைப்புகள்',
    en: 'Settings',
    hi: 'सेटिंग्स',
  },
  indicator_active: {
    ta: 'இயக்கத்தில்',
    en: 'Active',
    hi: 'सक्रिय',
  },
  indicator_standby: {
    ta: 'தயார்',
    en: 'Standby',
    hi: 'तैयार',
  },
  status_limit_reached: {
    ta: 'இன்றைய அதிகபட்ச நஷ்ட வரம்பு எட்டப்பட்டது. மூலதனப் பாதுகாப்பிற்காக ஆட்டோ டிரேட் நிறுத்தப்பட்டது.',
    en: 'Daily trading loss limit reached. Auto trading paused to protect your capital.',
    hi: 'दैनिक हानि सीमा पूरी हो गई है। पूंजी सुरक्षा के लिए ऑटो ट्रेड रोक दिया गया है।',
  },
  reason_duration: {
    ta: 'நிர்ணயிக்கப்பட்ட நேர வரம்பு முடிந்ததால் விற்கப்பட்டது',
    en: 'Closed automatically at Take-Profit hold duration limit',
    hi: 'निर्धारित समय सीमा पूरी होने पर ऑटो बंद किया गया',
  },
  all_sectors: {
    ta: 'அனைத்து 10 துறைகள்',
    en: 'All 10 Sectors',
    hi: 'सभी 10 सेक्टर',
  },
  sector_subtitle_10: {
    ta: '10 முக்கியத் துறைகளில் உள்ள 432 நம்பகமான மற்றும் குறைந்த விலை பங்குகள் (Banking, Finance, Steel, Gold, Energy மற்றும் பல)',
    en: '432 trustworthy blue-chip & affordable NSE stocks across 10 key sectors (Banking, Finance, Steel, Gold, Energy & more)',
    hi: '10 प्रमुख सेक्टरों (Banking, Finance, Steel, Gold, Energy आदि) के 432 भरोसेमंद व किफ़ायती शेयर',
  },
  active_positions_count: {
    ta: 'நடப்பு வர்த்தகங்கள்',
    en: 'Active Positions',
    hi: 'चालू पोजीशन',
  },
  multi_trade_label: {
    ta: 'பல வர்த்தக முறை (Multi-Trade)',
    en: 'Multi-Trade Mode',
    hi: 'मल्टी-ट्रेड मोड',
  },
  multi_trade_desc: {
    ta: 'ஒரே நேரத்தில் ஒன்றுக்கு மேற்பட்ட பாதுகாப்பான பங்குகளைத் தானாக நிர்வகிக்கவும்',
    en: 'Manage multiple simultaneous positions automatically across top-scoring stocks',
    hi: 'एक साथ कई मजबूत शेयरों में ऑटो ट्रेड और पोजीशन प्रबंधित करें',
  },
  max_positions_label: {
    ta: 'அதிகபட்ச ஒரே நேர நிலைகள்',
    en: 'Max Simultaneous Positions',
    hi: 'अधिकतम एक साथ पोजीशन',
  },
  daily_limit_label: {
    ta: 'தினசரி வர்த்தக நஷ்ட வரம்பு (Daily Trading Limit)',
    en: 'Daily Trading Loss Limit',
    hi: 'दैनिक ट्रेडिंग हानि सीमा',
  },
  daily_limit_desc: {
    ta: 'இன்றைய மொத்த நஷ்டம் இந்த வரம்பை எட்டியதும் புதிய வர்த்தகங்கள் உடனே நிறுத்தப்படும்',
    en: 'Automatically halts new trades for the day if realized losses reach this ceiling',
    hi: 'आज का नुकसान इस सीमा तक पहुंचने पर नए ट्रेड अपने आप बंद हो जाएंगे',
  },
  daily_limit_banner: {
    ta: 'தினசரி வரம்பு',
    en: 'Daily Limit',
    hi: 'दैनिक सीमा',
  },
  settings_title: {
    ta: 'அமைப்புகள் & இடர் மேலாண்மை',
    en: 'Settings & Risk Management',
    hi: 'सेटिंग्स और जोखिम प्रबंधन',
  },
  settings_subtitle: {
    ta: 'Stop-Loss & Take-Profit கால அளவு, மார்க்கெட் பாதுகாப்பு (Market Protection), சந்தை சரிபார்ப்பு இடைவெளி, தினசரி வரம்பு மற்றும் Multi-Trade அமைப்புகளை இங்கே மாற்றலாம்.',
    en: 'Adjust Stop-Loss & Take-Profit durations, Market Protection, Market Check Interval, Daily Limit, and Multi-Trade slots.',
    hi: 'स्टॉप-लॉस और टेक-प्रॉफिट अवधि, मार्केट प्रोटेक्शन, बाज़ार जांच अंतराल, दैनिक सीमा और मल्टी-ट्रेड यहाँ से नियंत्रित करें।',
  },
  settings_sl_tp_section: {
    ta: 'Stop-Loss & Take-Profit கால அளவு கட்டுப்பாடுகள்',
    en: 'Stop-Loss & Take-Profit Duration Controls',
    hi: 'स्टॉप-लॉस और टेक-प्रॉफिट अवधि नियंत्रण',
  },
  settings_sl_pct: {
    ta: 'Stop-Loss சதவீதம் (%)',
    en: 'Stop-Loss Percentage (%)',
    hi: 'स्टॉप-लॉस प्रतिशत (%)',
  },
  settings_tp_pct: {
    ta: 'Take-Profit சதவீதம் (%)',
    en: 'Take-Profit Percentage (%)',
    hi: 'टेक-प्रॉफिट प्रतिशत (%)',
  },
  settings_sl_duration: {
    ta: 'Stop-Loss உறுதிப்படுத்தும் கால அளவு (வினாடிகள்)',
    en: 'Stop-Loss Trigger Duration (seconds)',
    hi: 'स्टॉप-लॉस पुष्टि अवधि (सेकंड)',
  },
  settings_sl_duration_hint: {
    ta: '0 வினாடி = உடனடி எக்ஸிட் · தற்காலிக விலை ஏற்ற இறக்கத்தைத் தவிர்க்க வினாடிகளை அதிகரிக்கலாம்',
    en: '0s = instant exit · Increase duration to confirm sustained dip before triggering Stop-Loss',
    hi: '0 सेकंड = तुरंत एग्जिट · अस्थायी उतार-चढ़ाव से बचने के लिए अवधि बढ़ाएं',
  },
  settings_tp_duration: {
    ta: 'Take-Profit அதிகபட்ச கால அளவு (நிமிடங்கள்)',
    en: 'Take-Profit Max Hold Duration (minutes)',
    hi: 'टेक-प्रॉफिट अधिकतम होल्ड अवधि (मिनट)',
  },
  settings_tp_duration_hint: {
    ta: 'இலக்கு எட்டும் வரை அல்லது இந்த கால அளவு முடியும் வரை நிலையை வைத்திருக்கும்',
    en: 'Holds until profit target hits or automatically closes when this duration elapses',
    hi: 'लक्ष्य पूरा होने या यह समय अवधि समाप्त होने पर पोजीशन स्वतः बंद हो जाएगी',
  },
  settings_save_btn: {
    ta: 'அமைப்புகளைச் சேமி',
    en: 'Save Settings',
    hi: 'सेटिंग्स सेव करें',
  },
  settings_saved_msg: {
    ta: 'அமைப்புகள் சேமிக்கப்பட்டன',
    en: 'Settings saved',
    hi: 'सेटिंग्स सेव हो गईं',
  },
  settings_reset_defaults: {
    ta: 'இயல்புநிலைக்கு மீட்டமை',
    en: 'Reset Defaults',
    hi: 'डिफ़ॉल्ट रीसेट करें',
  },
  about_section_title: {
    ta: 'நிறுவனம் பற்றி (About)',
    en: 'About Easy Auto Trading',
    hi: 'कंपनी के बारे में (About)',
  },
  about_company_name: {
    ta: 'Easy Auto Trading Technologies Pvt. Ltd.',
    en: 'Easy Auto Trading Technologies Pvt. Ltd.',
    hi: 'Easy Auto Trading Technologies Pvt. Ltd.',
  },
  about_company_desc: {
    ta: 'சில்லறை முதலீட்டாளர்கள் மற்றும் தொடக்கநிலை வர்த்தகர்களுக்காக தமிழ், ஆங்கிலம் மற்றும் இந்தி மொழிகளில் எளிய, பாதுகாப்பான மற்றும் வெளிப்படையான தானியங்கி பங்கு வர்த்தகத் தொழில்நுட்பத்தை உருவாக்கும் இந்திய ஃபின்டெக் தளம்.',
    en: 'An Indian retail fintech platform building accessible, risk-first automated equity scanning and execution tools in Tamil, English, and Hindi for disciplined intraday participants.',
    hi: 'तमिल, अंग्रेजी और हिंदी में खुदरा निवेशकों के लिए सुरक्षित, अनुशासित और पारदर्शी ऑटोमेटेड ट्रेडिंग तकनीक बनाने वाला भारतीय फिनटेक प्लेटफॉर्म।',
  },
  about_hq_label: {
    ta: 'தலைமையகம்',
    en: 'Headquarters',
    hi: 'मुख्यालय',
  },
  about_hq_val: {
    ta: 'சென்னை, தமிழ்நாடு, இந்தியா',
    en: 'Chennai, Tamil Nadu, India',
    hi: 'चेन्नई, तमिलनाडु, भारत',
  },
  about_coverage_label: {
    ta: 'சந்தை உள்ளடக்கம்',
    en: 'Market Coverage',
    hi: 'बाज़ार कवरेज',
  },
  about_coverage_val: {
    ta: '10 முக்கிய NSE துறைகள் · 432 நம்பகமான & குறைந்த விலை பங்குகள்',
    en: '10 Key NSE Sectors · 432 Trusted & Affordable NSE Equities',
    hi: '10 प्रमुख NSE सेक्टर · 432 भरोसेमंद और किफ़ायती शेयर',
  },
  about_compliance_label: {
    ta: 'பாதுகாப்பு & ஒழுங்குமுறை',
    en: 'Execution & Compliance',
    hi: 'सुरक्षा और अनुपालन',
  },
  about_compliance_val: {
    ta: 'SEBI அங்கீகரிக்கப்பட்ட Multi-Broker API (Angel One, Zerodha, Groww, Upstox, Dhan) · சர்வர்-சைடு கீ பாதுகாப்பு',
    en: 'SEBI-Registered Multi-Broker API (Angel One, Zerodha, Groww, Upstox, Dhan) · Server-Side Secret Isolation',
    hi: 'SEBI पंजीकृत मल्टी-ब्रोकर API (Angel One, Zerodha, Groww, Upstox, Dhan) · सर्वर-साइड सुरक्षा',
  },
  about_support_label: {
    ta: 'தொடர்பு',
    en: 'Support',
    hi: 'संपर्क',
  },
  about_support_val: {
    ta: 'support@easyautotrading.in',
    en: 'support@easyautotrading.in',
    hi: 'support@easyautotrading.in',
  },
  chart_tap_hint: {
    ta: 'விளக்கப்படம் பார்க்க பங்கைத் தொடவும் (1நாள் – 1வருடம்)',
    en: 'Tap any stock or chart to view 1D – 1Y interactive charts',
    hi: '1 दिन से 1 वर्ष का चार्ट देखने के लिए किसी भी शेयर पर टैप करें',
  },
  chart_open_btn: {
    ta: 'சார்ட்',
    en: 'Chart',
    hi: 'चार्ट',
  },
  tf_1D: {
    ta: '1 நாள்',
    en: '1D',
    hi: '1 दिन',
  },
  tf_1W: {
    ta: '1 வாரம்',
    en: '1W',
    hi: '1 सप्ताह',
  },
  tf_1M: {
    ta: '1 மாதம்',
    en: '1M',
    hi: '1 महीना',
  },
  tf_3M: {
    ta: '3 மாதங்கள்',
    en: '3M',
    hi: '3 महीने',
  },
  tf_6M: {
    ta: '6 மாதங்கள்',
    en: '6M',
    hi: '6 महीने',
  },
  tf_1Y: {
    ta: '1 வருடம்',
    en: '1Y',
    hi: '1 वर्ष',
  },
  chart_period_open: {
    ta: 'தொடக்க விலை',
    en: 'Period Open',
    hi: 'शुरुआती मूल्य',
  },
  chart_period_high: {
    ta: 'உச்ச விலை',
    en: 'Period High',
    hi: 'उच्चतम मूल्य',
  },
  chart_period_low: {
    ta: 'குறைந்த விலை',
    en: 'Period Low',
    hi: 'न्यूनतम मूल्य',
  },
  chart_period_change: {
    ta: 'கால மாற்றம்',
    en: 'Period Change',
    hi: 'अवधि बदलाव',
  },
  chart_scrub_hint: {
    ta: 'விலையைப் பார்க்க சார்ட்டில் விரல் அல்லது மவுஸை நகர்த்தவும்',
    en: 'Hover or drag across the chart to inspect price points',
    hi: 'कीमत देखने के लिए चार्ट पर माउस या उंगली घुमाएँ',
  },
  ai_voice_btn: {
    ta: 'AI குரல்',
    en: 'AI Voice',
    hi: 'AI वॉइस',
  },
  ai_voice_title: {
    ta: 'AI குரல் சந்தை ஆய்வாளர் (Voice AI)',
    en: 'AI Voice Market Analyst',
    hi: 'AI वॉइस मार्केट विश्लेषक',
  },
  ai_voice_subtitle: {
    ta: 'இன்றைய அப்டேட், 1நாள்–1வருடம் சார்ட் சரிபார்ப்பு, லாப/நஷ்ட காரணம் & போக்கு கணிப்பு — தமிழ், English (முதன்மை) & हिंदी',
    en: 'Daily updates, 1D–1Y chart verification, profit/loss turning points & directional outlook — Tamil, English & Hindi',
    hi: 'दैनिक अपडेट, 1D–1Y चार्ट जांच, लाभ/हानि के कारण और रुझान अनुमान — तमिल, अंग्रेजी और हिंदी में',
  },
  ai_auto_read: {
    ta: 'ஆட்டோ ரீட் (தானாக வாசி)',
    en: 'Auto-Read Aloud',
    hi: 'ऑटो रीड (खुद पढ़ें)',
  },
  ai_speak_prompt: {
    ta: 'பேசி கேளுங்கள் (Mic)',
    en: 'Tap to Speak',
    hi: 'बोलकर पूछें',
  },
  ai_listening: {
    ta: 'கேட்கிறது... நிறுத்த அழுத்தவும்',
    en: 'Listening... Tap to stop',
    hi: 'सुन रहा है... रोकने के लिए टैप करें',
  },
  ai_transcribing: {
    ta: 'உங்கள் குரலைப் புரிந்துகொள்கிறது...',
    en: 'Understanding your voice...',
    hi: 'आपकी आवाज़ समझ रहा है...',
  },
  ai_analyzing: {
    ta: 'AI தரவுகளை ஆய்வு செய்கிறது...',
    en: 'AI analyzing live data...',
    hi: 'AI लाइव डेटा का विश्लेषण कर रहा है...',
  },
  ai_quick_today: {
    ta: 'இன்னைக்கு என்ன நடந்தது?',
    en: 'What happened today?',
    hi: 'आज क्या हुआ? (डेली अपडेट)',
  },
  ai_quick_stock_check: {
    ta: '1W–1Y சரிபார் & லாப/நஷ்ட காரணம்',
    en: 'Check 1W–1Y & Why Profit/Loss',
    hi: '1W–1Y जांच और लाभ/हानि कारण',
  },
  ai_quick_outlook: {
    ta: 'மேல போகுமா கீழ போகுமா? (கணிப்பு)',
    en: 'Will it go Up or Down? (Outlook)',
    hi: 'ऊपर जाएगा या नीचे? (अनुमान)',
  },
  ai_input_placeholder: {
    ta: 'கேள்வி கேளுங்கள் (எ.கா. இன்னைக்கு என்ன நடந்தது? அல்லது HDFCBANK மேல போகுமா?)',
    en: 'Ask anything (e.g. What happened today? or Will HDFCBANK move up?)',
    hi: 'कुछ भी पूछें (जैसे आज क्या हुआ? या HDFCBANK ऊपर जाएगा?)',
  },
  ai_ask_btn: {
    ta: 'கேள்',
    en: 'Ask AI',
    hi: 'पूछें',
  },
  ai_play_voice: {
    ta: 'குரலில் கேள்',
    en: 'Read Aloud',
    hi: 'आवाज़ में सुनें',
  },
  ai_stop_voice: {
    ta: 'குரலை நிறுத்து',
    en: 'Stop Audio',
    hi: 'आवाज़ रोकें',
  },
  ai_speaking_now: {
    ta: 'AI பேசுகிறது...',
    en: 'AI Speaking...',
    hi: 'AI बोल रहा है...',
  },
  ai_section_profit_loss: {
    ta: 'லாபம் / நஷ்டம் & திருப்புமுனை காரணம்',
    en: 'Why Profit / Loss & Turning Points',
    hi: 'लाभ / हानि और टर्निंग पॉइंट कारण',
  },
  ai_section_timeframe: {
    ta: '1D – 1Y சார்ட் தரவு சரிபார்ப்பு',
    en: '1D – 1Y Chart Verification',
    hi: '1D – 1Y चार्ट डेटा जांच',
  },
  ai_section_outlook: {
    ta: 'ஒட்டுமொத்த போக்கு கணிப்பு (Overall Guess)',
    en: 'Overall Directional Estimate',
    hi: 'समग्र दिशा अनुमान (Overall Guess)',
  },
  ai_dir_UP: {
    ta: 'மேல போகும் வாய்ப்பு (UP)',
    en: 'Bullish Bias (UP)',
    hi: 'ऊपर जाने की संभावना (UP)',
  },
  ai_dir_DOWN: {
    ta: 'கீழ போகும் வாய்ப்பு (DOWN)',
    en: 'Bearish Bias (DOWN)',
    hi: 'नीचे जाने की संभावना (DOWN)',
  },
  ai_dir_SIDEWAYS: {
    ta: 'நடுநிலை / சீரான போக்கு (SIDEWAYS)',
    en: 'Neutral / Sideways',
    hi: 'स्थिर / साइडवेज (SIDEWAYS)',
  },
  ai_select_stock_label: {
    ta: 'பங்கைத் தேர்ந்தெடு:',
    en: 'Focus Stock:',
    hi: 'शेयर चुनें:',
  },
  ai_chart_analyze_btn: {
    ta: 'AI குரல் ஆய்வு (1D–1Y & கணிப்பு)',
    en: 'AI Voice Read (1D–1Y & Outlook)',
    hi: 'AI वॉइस विश्लेषण (1D–1Y)',
  },
  ai_mic_denied: {
    ta: 'மைக்ரோஃபோன் அனுமதி கிடைக்கவில்லை. கீழே டைப் செய்து அல்லது Quick பட்டன்களைப் பயன்படுத்திக் கேட்கலாம்.',
    en: 'Microphone permission unavailable. You can type your question or tap any quick button below.',
    hi: 'माइक्रोफ़ोन की अनुमति नहीं मिली। आप नीचे टाइप कर सकते हैं या क्विक बटन दबाएं।',
  },
  peak_price_label: {
    ta: 'உச்ச விலை (Peak)',
    en: 'Peak Price',
    hi: 'उच्चतम मूल्य (Peak)',
  },
  trailing_active_badge: {
    ta: 'உச்ச விலை கண்காணிப்பு செயலில் (Trailing Stop)',
    en: 'Peak Tracking Active (Trailing Stop)',
    hi: 'उच्चतम मूल्य ट्रैकिंग सक्रिय (Trailing Stop)',
  },
  trailing_exit_label: {
    ta: 'டிரெய்லிங் விற்கும் விலை',
    en: 'Trailing Exit',
    hi: 'ट्रेलिंग एग्जिट',
  },
  settings_check_interval: {
    ta: 'சந்தை சரிபார்ப்பு கால இடைவெளி (நிமிடங்கள்)',
    en: 'Market Check Interval (minutes)',
    hi: 'बाज़ार जांच अंतराल (मिनट)',
  },
  settings_check_interval_hint: {
    ta: 'கடைசி சரிபார்ப்பிலிருந்து இந்த கால இடைவெளி (இயல்புநிலை 2.5 நிமிடம்) முடிந்த பின்னரே அடுத்த புதிய சந்தை சரிபார்ப்பு நடைபெறும் (0 = உடனடி)',
    en: 'Waits until this cooldown elapses (default 2.5 min) after the last market scan before evaluating new entries (0 = instant)',
    hi: 'पिछली जांच के बाद यह अवधि (डिफ़ॉल्ट 2.5 मिनट) पूरी होने तक अगली नई बाज़ार जांच के लिए प्रतीक्षा करेगा (0 = तुरंत)',
  },
  settings_interval_instant: {
    ta: 'உடனடி (0m)',
    en: 'Instant (0m)',
    hi: 'तुरंत (0m)',
  },
  next_check_waiting: {
    ta: 'அடுத்த சந்தை சரிபார்ப்பு வரை காத்திருக்கிறது',
    en: 'Waiting for next market check',
    hi: 'अगली बाज़ार जांच की प्रतीक्षा',
  },
  affordable_filter_btn: {
    ta: 'குறைந்த விலை (≤ ₹500)',
    en: 'Affordable (≤ ₹500)',
    hi: 'कम कीमत (≤ ₹500)',
  },
  market_protection_title: {
    ta: 'மார்க்கெட் பாதுகாப்பு (Market Protection)',
    en: 'Market Protection',
    hi: 'मार्केट प्रोटेक्शन (Market Protection)',
  },
  market_protection_desc: {
    ta: 'திடீர் விலை ஏற்றம் அல்லது சறுக்கலில் (slippage) சிக்காமல், பாதுகாப்பான விலை வரம்பிற்குள் மட்டுமே வாங்குதல் மற்றும் விற்பனை ஆர்டர்களை இயக்கும்.',
    en: 'Protects market orders from sudden spikes and slippage by capping execution within a safe price band.',
    hi: 'अचानक कीमत उछाल या स्लिपेज से बचाने के लिए ऑर्डर केवल सुरक्षित मूल्य सीमा के भीतर ही निष्पादित करता है।',
  },
  market_protection_band_label: {
    ta: 'பாதுகாப்பு வரம்பு சதவீதம் (%)',
    en: 'Protection Band (%)',
    hi: 'सुरक्षा सीमा प्रतिशत (%)',
  },
  market_protection_band_hint: {
    ta: 'வாங்கும்போது அதிகபட்சம் +வரம்பு, விற்கும்போது குறைந்தபட்சம் -வரம்பு விலை பாதுகாப்பாகப் பயன்படுத்தப்படும். திடீர் விலை ஜம்ப் உள்ள பங்குகள் தவிர்க்கப்படும்.',
    en: 'Applies +band max on Buy orders, -band min on Sell orders, and skips sudden single-tick spike entries.',
    hi: 'खरीद ऑर्डर पर अधिकतम +सीमा और बिक्री पर न्यूनतम -सीमा लागू होती है, तथा अचानक उछाल वाले शेयरों से बचाव होता है।',
  },
  market_protection_active_badge: {
    ta: 'செயலில் உள்ளது',
    en: 'Active',
    hi: 'सक्रिय',
  },
  market_protection_off_badge: {
    ta: 'நிறுத்தப்பட்டுள்ளது',
    en: 'Off',
    hi: 'बंद',
  },
  market_protection_buy_cap: {
    ta: 'வாங்கும் உச்ச வரம்பு',
    en: 'Buy Cap',
    hi: 'खरीद सीमा',
  },
  market_protection_sell_floor: {
    ta: 'விற்கும் குறைந்த வரம்பு',
    en: 'Sell Floor',
    hi: 'बिक्री सीमा',
  },
  col_action: {
    ta: 'வாங்கு / விற்க',
    en: 'Buy / Sell',
    hi: 'खरीदें / बेचें',
  },
  buy_now_btn: {
    ta: 'வாங்கு (Buy)',
    en: 'Buy Now',
    hi: 'खरीदें (Buy)',
  },
  sell_now_btn: {
    ta: 'விற்க (Sell)',
    en: 'Sell Now',
    hi: 'बेचें (Sell)',
  },
  manual_trade_title: {
    ta: 'நேரடி வாங்குதல் & விற்பனை (Manual / Auto)',
    en: 'Buy & Sell Order (Manual / Auto)',
    hi: 'सीधा खरीद और बिक्री ऑर्डर (Manual / Auto)',
  },
  manual_amount_label: {
    ta: 'முதலீட்டுத் தொகை (₹)',
    en: 'Order Amount (₹)',
    hi: 'निवेश राशि (₹)',
  },
  auto_protect_label: {
    ta: 'தானியங்கி பாதுகாப்பு (Auto SL & Trailing TP)',
    en: 'Auto Protection (SL & Trailing TP)',
    hi: 'ऑटो सुरक्षा (SL व ट्रेलिंग TP)',
  },
  auto_protect_hint: {
    ta: 'ON = Stop-Loss / 4%+ லாப டிரெய்லிங் மூலம் தானாக விற்கும் · OFF = நீங்கள் விற்கும் வரை கையில் இருக்கும்',
    en: 'ON = auto-exits via Stop-Loss & Trailing Target · OFF = stays open until you click Sell manually',
    hi: 'ON = स्टॉप-लॉस और ट्रेलिंग लक्ष्य पर ऑटो बिक्री · OFF = जब तक आप न बेचें, खुला रहेगा',
  },
  manual_buy_success: {
    ta: 'பங்கு வாங்கப்பட்டது',
    en: 'Buy order executed',
    hi: 'खरीद ऑर्डर पूरा हुआ',
  },
  manual_sell_success: {
    ta: 'பங்கு விற்கப்பட்டது',
    en: 'Position sold',
    hi: 'पोजीशन बेची गई',
  },
  insufficient_balance_msg: {
    ta: 'போதுமான இருப்பு இல்லை. முதலீட்டை அதிகரிக்கவும் அல்லது நடப்பு வர்த்தகத்தை விற்கவும்.',
    en: 'Insufficient available balance. Increase capital or exit an open position first.',
    hi: 'पर्याप्त बैलेंस नहीं है। पूंजी बढ़ाएं या मौजूदा पोजीशन बेचें।',
  },
  auto_bot_toggle_short: {
    ta: 'ஆட்டோ டிரேட்',
    en: 'Auto Bot',
    hi: 'ऑटो बॉट',
  },
  pos_tag_manual: {
    ta: 'மேனுவல்',
    en: 'Manual',
    hi: 'मैनुअल',
  },
  pos_tag_auto: {
    ta: 'ஆட்டோ',
    en: 'Auto',
    hi: 'ऑटो',
  },
  pos_manual_exit_only: {
    ta: 'நேரடி விற்றல் மட்டும் (Auto Exit OFF)',
    en: 'Manual Sell Only (Auto Exit OFF)',
    hi: 'केवल मैनुअल बिक्री (Auto Exit OFF)',
  },
  status_profit_target_reached: {
    ta: 'நீங்கள் செட் செய்த பர்சன்டேஜ் / தொகை வரம்பு எட்டப்பட்டது! லாபத்தைப் பாதுகாக்க போட் நிறுத்தப்பட்டது.',
    en: 'Configured Percentage / Amount limit reached! Bot paused for the day to lock in gains.',
    hi: 'निर्धारित प्रतिशत / राशि सीमा पूरी हो गई! मुनाफा सुरक्षित करने के लिए बॉट रोक दिया गया है।',
  },
  status_max_trades_reached: {
    ta: 'இன்றைய அதிகபட்ச டிரேடு எண்ணிக்கை எட்டப்பட்டது. புதிய டிரேடுகள் நாளை வரை நிறுத்தப்பட்டன.',
    en: 'Daily maximum trades limit reached. No new entries until tomorrow.',
    hi: 'आज की अधिकतम ट्रेड सीमा पूरी हो गई है। अब कल तक नए ट्रेड नहीं खुलेंगे।',
  },
  reason_kill_switch: {
    ta: 'கில் ஸ்விட்ச் மூலம் அவசரமாக விற்கப்பட்டது',
    en: 'Closed immediately via Emergency Kill Switch',
    hi: 'इमरजेंसी किल स्विच से तुरंत बंद किया गया',
  },
  kill_switch_btn: {
    ta: 'கில் ஸ்விட்ச் (நிறுத்து & அனைத்தையும் விற்க)',
    en: 'Kill Switch (Stop & Close All)',
    hi: 'किल स्विच (रोकें और सब बेचें)',
  },
  trailing_gap_label: {
    ta: 'டிரெய்லிங் கேப் (உச்ச விலையிலிருந்து %)',
    en: 'Trailing Gap (% below Peak Price)',
    hi: 'ट्रेलिंग गैप (पीक प्राइस से % नीचे)',
  },
  trailing_gap_hint: {
    ta: 'விலை 4%+ இலக்கைத் தாண்டிய பின், உச்ச விலையிலிருந்து இந்த கேப் அளவு சரிந்தால் உடனே விற்கும் (0.25% மிகவும் இறுக்கமானது).',
    en: 'Once price crosses target, auto-sells if it drops this % below Peak Price (0.25% is tight; test in Demo).',
    hi: 'लक्ष्य पार करने के बाद, उच्चतम मूल्य से इतना % गिरने पर तुरंत बेचता है (0.25% बहुत टाइट है)।',
  },
  trade_fee_section: {
    ta: 'டிரேடு செலவு & யதார்த்த டெமோ (Fee & Demo Simulation)',
    en: 'Trade Cost & Realistic Demo Simulation',
    hi: 'ट्रेड लागत और वास्तविक डेमो सिमुलेशन',
  },
  trade_fee_label: {
    ta: 'ஒரு டிரேடு செலவு — வாங்கு + விற்க (₹)',
    en: 'Estimated Cost per Round-Trip Trade (₹)',
    hi: 'प्रति ट्रेड अनुमानित खर्च — खरीद + बिक्री (₹)',
  },
  trade_fee_hint: {
    ta: 'டார்கெட்டில் இந்தச் செலவு % சேர்க்கப்படும் (மொத்த டார்கெட் % = செலவு % + நிகர லாப %). டெமோ மற்றும் லைவ் இரண்டிலும் கழிக்கப்படும்.',
    en: 'Added into target % (Total Target % = Fee % + Net Profit %) and deducted from P&L in both Demo & Live.',
    hi: 'लक्ष्य % में खर्च % जोड़ा जाता है (कुल लक्ष्य % = खर्च % + शुद्ध लाभ %) और डेमो व लाइव दोनों में काटा जाता है।',
  },
  skip_fee_guard_label: {
    ta: 'செலவை விட லாபம் குறைவாக இருந்தால் டிரேடைத் தவிர்',
    en: 'Skip trade if expected profit does not clearly beat fee',
    hi: 'यदि अपेक्षित लाभ खर्च से काफी अधिक न हो तो ट्रेड छोड़ दें',
  },
  skip_fee_guard_hint: {
    ta: 'சிறிய ஒதுக்கீட்டில் ₹20 செலவு லாபத்தைக் குறைக்குமெனில், போட் அந்த டிரேடை தானாகத் தவிர்க்கும்.',
    en: 'Prevents the bot from taking small-allocation trades where round-trip fees eat the target profit.',
    hi: 'छोटी राशि वाले उन ट्रेडों से बचाता है जहाँ ₹20 का खर्च मुनाफा खत्म कर सकता है।',
  },
  realistic_demo_label: {
    ta: 'யதார்த்த டெமோ முறை (Slippage, Spread & Latency)',
    en: 'Realistic Demo Execution (Slippage, Spread & Latency)',
    hi: 'वास्तविक डेमो मोड (Slippage, Spread व देरी)',
  },
  realistic_demo_hint: {
    ta: 'வாங்கும் விலை சற்று அதிகமாகவும், விற்கும் விலை சற்று குறைவாகவும், சிறிய ஆர்டர் தாமதம் & செலவுடன் லைவ் போல இயங்கும்.',
    en: 'Simulates slightly higher buy fills, lower sell fills, brief order delay, and ₹20 cost to mirror Live trading.',
    hi: 'लाइव जैसा अनुभव देने के लिए थोड़ा अधिक खरीद भाव, कम बिक्री भाव, हल्की देरी और ₹20 खर्च जोड़ता है।',
  },
  daily_profit_target_label: {
    ta: 'பர்சன்டேஜ் (%) / வரம்புத் தொகை (₹)',
    en: 'Percentage (%) / Amount Limit (₹)',
    hi: 'प्रतिशत (%) / राशि सीमा (₹)',
  },
  daily_profit_target_desc: {
    ta: 'நீங்கள் கைமுறையாக செட் செய்யும் பர்சன்டேஜ் (%) அல்லது ₹5,000 / ₹10,000 / ₹20,000 வரம்பு எட்டும் வரை போட் தொடர்ந்து டிரேட் செய்யும்',
    en: 'Set any manual Percentage (%) or ₹ Amount limit (e.g. ₹5,000 / ₹10,000 / ₹20,000) — the bot keeps trading until that limit is reached',
    hi: 'बॉट तब तक ट्रेड करता रहेगा जब तक आपकी सेट की गई प्रतिशत (%) या ₹ राशि सीमा (जैसे ₹5,000 / ₹10,000 / ₹20,000) पूरी न हो जाए',
  },
  daily_target_mode_amount: {
    ta: 'தொகை (₹)',
    en: '₹ Amount',
    hi: '₹ राशि',
  },
  daily_target_mode_percent: {
    ta: 'பர்சன்டேஜ் (%)',
    en: '% Percentage',
    hi: '% प्रतिशत',
  },
  daily_target_amount_hint: {
    ta: '₹5,000, ₹10,000, ₹20,000 என எந்த வரம்பும் செட் செய்யலாம்; அந்தத் தொகை எட்டும் வரை போட் டிரேட் செய்யும்.',
    en: 'Set any limit like ₹5,000, ₹10,000, or ₹20,000 — the bot keeps trading until today’s profit hits this limit.',
    hi: '₹5,000, ₹10,000, ₹20,000 जैसी कोई भी सीमा सेट करें — लाभ इस सीमा तक पहुंचने तक बॉट चलेगा।',
  },
  daily_target_percent_hint: {
    ta: 'உங்கள் விருப்பப்படி எத்தனை பர்சன்டேஜ் (%) வேண்டுமானாலும் மேனுவலாக செட் செய்யலாம் (உச்ச வரம்பு இல்லை).',
    en: 'Manually set any percentage (%) you want with no upper cap.',
    hi: 'बिना किसी ऊपरी सीमा के मनचाहा प्रतिशत (%) मैनुअल सेट करें।',
  },
  daily_max_trades_label: {
    ta: 'தினசரி அதிகபட்ச டிரேடு எண்ணிக்கை',
    en: 'Max Trades Per Day',
    hi: 'प्रतिदिन अधिकतम ट्रेड सीमा',
  },
  daily_max_trades_desc: {
    ta: 'ஒரு நாளைக்கு அதிகபட்சம் இந்த எண்ணிக்கைக்கு மேல் போட் புதிய டிரேடுகள் எடுக்காது',
    en: 'Caps total trades executed per day to prevent overtrading',
    hi: 'ओवर-ट्रेडिंग रोकने के लिए प्रतिदिन कुल ट्रेडों की संख्या सीमित करता है',
  },
  daily_profit_banner: {
    ta: 'பர்சன்டேஜ் / தொகை வரம்பு',
    en: 'Percentage / Amount Limit',
    hi: 'प्रतिशत / राशि सीमा',
  },
  daily_trades_banner: {
    ta: 'இன்றைய டிரேடுகள்',
    en: "Today's Trades",
    hi: 'आज के ट्रेड',
  },
  fee_guard_skipped_notice: {
    ta: 'ஒரு பொசிஷன் தொகையில் எதிர்பார்க்கும் லாபம் ₹20 செலவை விட அதிகம் இல்லாததால் போட் காத்திருக்கிறது. முதலீட்டை அதிகரிக்கவும் அல்லது பொசிஷன் எண்ணிக்கையைக் குறைக்கவும்.',
    en: 'Bot paused entry: expected profit on per-trade allocation is not comfortably above the trade cost. Increase budget or reduce max positions.',
    hi: 'प्रति ट्रेड राशि पर अपेक्षित लाभ ₹20 खर्च से अधिक न होने के कारण बॉट रुका है। बजट बढ़ाएं या पोजीशन संख्या कम करें।',
  },
  trade_fee_deducted_label: {
    ta: 'செலவு',
    en: 'Fee',
    hi: 'खर्च',
  },
  momentum_section_title: {
    ta: 'மொமெண்டம் சிக்னல் & நிஃப்டி 50 வடிகட்டி (ORB + Volume + MA)',
    en: 'Momentum Signal & Nifty 50 Filter (ORB + Volume + MA)',
    hi: 'मोमेंटम सिग्नल और निफ्टी 50 फ़िल्टर (ORB + Volume + MA)',
  },
  momentum_enable_label: {
    ta: '2-படி மொமெண்டம் சிக்னல் (ORB + வால்யூம் + MA)',
    en: 'Enable 2-Part Momentum Signal + Trend Filter',
    hi: '2-स्टेप मोमेंटम सिग्नल और ट्रेंड फ़िल्टर चालू करें',
  },
  momentum_enable_desc: {
    ta: '15 நிமிட உச்ச முறிவு, அதிக வால்யூம் மற்றும் மூவிங் ஆவரேஜ் அனைத்தும் பொருந்தும்போது மட்டுமே போட் தானாக வாங்கும்',
    en: 'Auto-bot only enters when 15m high breakout, volume surge, and moving average trend align',
    hi: '15-मिनट हाई ब्रेकआउट, अधिक वॉल्यूम और मूविंग एवरेज सभी मेल खाने पर ही बॉट खरीदेगा',
  },
  momentum_orb_label: {
    ta: '1. முதல் 15 நிமிட உச்சத்தை உடைக்க வேண்டும் (15m ORB)',
    en: '1. Price Breaks First 15-Min High (ORB)',
    hi: '1. कीमत पहले 15-मिनट के उच्चतम स्तर को तोड़े (ORB)',
  },
  momentum_orb_hint: {
    ta: 'அன்றைய முதல் 15 நிமிட உச்சத்திற்கு மேல் விலை செல்லும்போது ஏற்றம் உறுதிப்படுத்தப்படும்',
    en: 'Confirms upward momentum when live price climbs above today’s opening 15-minute high',
    hi: 'आज के पहले 15 मिनट के उच्च स्तर से ऊपर जाने पर तेजी की पुष्टि होती है',
  },
  momentum_vol_label: {
    ta: '2. வால்யூம் சராசரியை விட அதிகம் (1.5x+)',
    en: '2. Volume Surge Multiplier vs Average',
    hi: '2. औसत से अधिक वॉल्यूम उछाल (1.5x+)',
  },
  momentum_vol_hint: {
    ta: 'வால்யூம் இல்லாத போலி ஏற்றத்தைத் தவிர்க்க சராசரியை விட 1.5 மடங்கு வால்யூம் கட்டாயம்',
    en: 'Requires volume at least 1.5x average so low-volume fake breakouts are skipped',
    hi: 'कम वॉल्यूम वाले झूठे ब्रेकआउट से बचने के लिए औसत से 1.5 गुना या अधिक वॉल्यूम जरूरी है',
  },
  momentum_ma_label: {
    ta: '3. விலை மூவிங் ஆவரேஜுக்கு மேல் (Trend Filter)',
    en: '3. Price Above Moving Average (Avoid Downtrends)',
    hi: '3. कीमत मूविंग एवरेज से ऊपर (डाउनट्रेंड से बचाव)',
  },
  momentum_ma_hint: {
    ta: 'பெரிய இறக்கத்தில் இருக்கும் பங்குகளை வடிகட்டி தவிர்க்கும்',
    en: 'Skips weak stocks trading below their moving average',
    hi: 'मूविंग एवरेज से नीचे चल रहे कमजोर शेयरों को फ़िल्टर करके छोड़ देता है',
  },
  momentum_nifty50_label: {
    ta: 'நிஃப்டி 50 (Nifty 50) பங்குகள் மட்டும்',
    en: 'Nifty 50 High-Liquidity Stocks Only',
    hi: 'केवल निफ्टी 50 (Nifty 50) उच्च-तरलता शेयर',
  },
  momentum_nifty50_hint: {
    ta: 'அதிக liquidity மற்றும் குறைந்த spread கொண்ட நிஃப்டி 50 பங்குகளில் மட்டும் வர்த்தகம் செய்யும்',
    en: 'Restricts auto-bot picks to liquid Nifty 50 bluechips with tight bid-ask spreads',
    hi: 'केवल अधिक लिक्विडिटी और कम स्प्रेड वाले निफ्टी 50 शेयरों में ही ट्रेड करता है',
  },
  momentum_price_cap_label: {
    ta: 'ஒரு பங்கின் அதிகபட்ச விலை வரம்பு (₹)',
    en: 'Max Share Price Cap (₹) for Budget Fit',
    hi: 'बजट के लिए अधिकतम शेयर मूल्य सीमा (₹)',
  },
  momentum_price_cap_hint: {
    ta: 'உங்கள் பட்ஜெட்டுக்கு (எ.கா. ₹2,000/பொசிஷன்) பொருந்தும் விலை குறைந்த நிஃப்டி 50 பங்குகளை மட்டும் தேர்ந்தெடுக்கும்',
    en: 'Filters to stocks priced at or below this cap (₹2,000 default) to fit split position budgets',
    hi: 'आपकी प्रति-ट्रेड राशि (जैसे ₹2,000) में फिट होने वाले कम कीमत के शेयर चुनता है',
  },
  momentum_caution_title: {
    ta: 'முக்கிய எச்சரிக்கை — தொடக்கப் புள்ளி மட்டும்',
    en: 'Important Caution — Starting Point Only',
    hi: 'महत्वपूर्ण चेतावनी — केवल एक शुरुआती ढांचा',
  },
  momentum_caution_body: {
    ta: 'இது நிரூபிக்கப்பட்ட லாப சூத்திரம் அல்ல, ஒரு தொடக்கப் புள்ளி மட்டுமே. பழைய டேட்டாவில் பேக்டெஸ்ட் (Backtest) செய்யாமல் நேரடியாக லைவ் மார்க்கெட்டில் பயன்படுத்தாதீர்கள். இது நிதி ஆலோசனை அல்ல.',
    en: 'This is not a guaranteed profit formula—only a starting framework. Never deploy it Live without backtesting on historical data first. This is not financial advice.',
    hi: 'यह कोई पक्का मुनाफ़ा फ़ॉर्मूला नहीं है, केवल एक शुरुआती तरीका है। पुराने डेटा पर बैकटेस्ट किए बिना इसे सीधे लाइव में न चलाएं। यह वित्तीय सलाह नहीं है।',
  },
  backtest_btn: {
    ta: 'பழைய டேட்டா பேக்டெஸ்ட் ஓட்டு (60 நாட்கள்)',
    en: 'Run 60-Day Backtest Simulation',
    hi: '60-दिन का बैकटेस्ट चलाएं',
  },
  backtest_summary_title: {
    ta: 'பேக்டெஸ்ட் முடிவுகள் (₹20 செலவு + Slippage கழித்தது)',
    en: 'Backtest Result (Net of ₹20 Fee & Slippage)',
    hi: 'बैकटेस्ट परिणाम (₹20 खर्च और स्लिपेज काटकर)',
  },
  backtest_trades_label: {
    ta: 'மொத்த டிரேடுகள்',
    en: 'Total Trades',
    hi: 'कुल ट्रेड',
  },
  backtest_winrate_label: {
    ta: 'வெற்றி விகிதம்',
    en: 'Win Rate',
    hi: 'जीत दर',
  },
  backtest_netpnl_label: {
    ta: 'நிகர லாபம் / நஷ்டம்',
    en: 'Net P&L',
    hi: 'शुद्ध लाभ / हानि',
  },
  backtest_drawdown_label: {
    ta: 'அதிகபட்ச சரிவு',
    en: 'Max Drawdown',
    hi: 'अधिकतम गिरावट',
  },
  backtest_note: {
    ta: 'டெமோ வரலாற்று மெழுகுவர்த்தி (Simulated Historical Candles) அடிப்படையிலான சோதனை. லைவ் சந்தை முடிவுகள் மாறுபடலாம்.',
    en: 'Simulated over 60 historical candle sessions for your current parameters; Live results may differ.',
    hi: 'आपकी वर्तमान सेटिंग्स पर 60 ऐतिहासिक सत्रों का सिमुलेशन; लाइव परिणाम भिन्न हो सकते हैं।',
  },
  scanner_nifty50_btn: {
    ta: 'Nifty 50 (≤ ₹2,000)',
    en: 'Nifty 50 (≤ ₹2,000)',
    hi: 'Nifty 50 (≤ ₹2,000)',
  },
  scanner_orb_signal_btn: {
    ta: 'ORB + 1.5x Vol',
    en: 'ORB + 1.5x Vol',
    hi: 'ORB + 1.5x Vol',
  },
  signal_orb_badge: {
    ta: 'ORB',
    en: 'ORB',
    hi: 'ORB',
  },
  signal_vol_short: {
    ta: 'Vol',
    en: 'Vol',
    hi: 'Vol',
  },
};

export function createTranslator(lang: AppLang) {
  return (key: string): string => TRANSLATIONS[key]?.[lang] ?? key;
}
