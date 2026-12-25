import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

// Configure your deployed backend URL via --dart-define=BACKEND_URL=https://...
// KITE_API_KEY and KITE_API_SECRET stay strictly on the server, never inside the APK.
const String kBackendUrl = String.fromEnvironment(
  'BACKEND_URL',
  defaultValue:
      'https://ais-pre-mxp5ltdq4o726evmdega4p-976012960565.asia-northeast1.run.app',
);

const double kMaxBudget = 100000.0;
const List<double> kBasePresets = [100, 500, 1000, 10000];
const List<double> kAddIncrements = [500, 1000, 10000, 50000];

void main() {
  runApp(const AutoTradeEasyApp());
}

enum AppLang { ta, en, hi }

enum SignalFilter { all, safe, avoid }

String formatInr(double amount, {int decimals = 2}) {
  final isNegative = amount < 0;
  final fixed = amount.abs().toStringAsFixed(decimals);
  final parts = fixed.split('.');
  final intPart = parts[0];
  final decPart = parts.length > 1 ? '.${parts[1]}' : '';

  if (intPart.length <= 3) {
    return '${isNegative ? '-' : ''}$intPart$decPart';
  }

  final lastThree = intPart.substring(intPart.length - 3);
  final remaining = intPart.substring(0, intPart.length - 3);
  final buffer = StringBuffer();
  for (int i = 0; i < remaining.length; i++) {
    buffer.write(remaining[i]);
    final posFromRight = remaining.length - 1 - i;
    if (posFromRight > 0 && posFromRight % 2 == 0) {
      buffer.write(',');
    }
  }
  return '${isNegative ? '-' : ''}${buffer.toString()},$lastThree$decPart';
}

class AutoTradeEasyApp extends StatefulWidget {
  const AutoTradeEasyApp({super.key});

  @override
  State<AutoTradeEasyApp> createState() => _AutoTradeEasyAppState();
}

class _AutoTradeEasyAppState extends State<AutoTradeEasyApp> {
  AppLang _lang = AppLang.ta;

  void _changeLang(AppLang lang) {
    setState(() => _lang = lang);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Easy Auto Trading',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0D7A5F),
          brightness: Brightness.light,
        ),
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF6F8F7),
      ),
      home: TradingHomeScreen(
        lang: _lang,
        onLangChanged: _changeLang,
      ),
    );
  }
}

class StockItem {
  final String symbol;
  final String name;
  final String sector;
  double price;
  double prevPrice;
  double momentumScore;
  bool isSafeToBuy;

  StockItem({
    required this.symbol,
    required this.name,
    required this.sector,
    required this.price,
    required this.prevPrice,
    required this.momentumScore,
    required this.isSafeToBuy,
  });

  double get changePercent =>
      prevPrice > 0 ? ((price - prevPrice) / prevPrice) * 100 : 0.0;
}

class ActivePosition {
  final String symbol;
  final String name;
  final double buyPrice;
  final double investedAmount;
  final double stopLossPrice;
  final double targetPrice;
  final String openedAt;
  double currentPrice;

  ActivePosition({
    required this.symbol,
    required this.name,
    required this.buyPrice,
    required this.investedAmount,
    required this.stopLossPrice,
    required this.targetPrice,
    required this.openedAt,
    required this.currentPrice,
  });

  double get pnlAmount =>
      investedAmount * ((currentPrice - buyPrice) / buyPrice);

  double get pnlPercent => ((currentPrice - buyPrice) / buyPrice) * 100;
}

class TradeRecord {
  final String symbol;
  final double buyPrice;
  final double sellPrice;
  final double pnl;
  final double pnlPercent;
  final String exitReasonKey;
  final String timeText;

  TradeRecord({
    required this.symbol,
    required this.buyPrice,
    required this.sellPrice,
    required this.pnl,
    required this.pnlPercent,
    required this.exitReasonKey,
    required this.timeText,
  });
}

List<StockItem> buildTop20NiftyStocks() {
  return [
    // Banking & Finance
    StockItem(
      symbol: 'HDFCBANK',
      name: 'HDFC Bank Ltd',
      sector: 'Banking',
      price: 1742.50,
      prevPrice: 1731.20,
      momentumScore: 81,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'ICICIBANK',
      name: 'ICICI Bank Ltd',
      sector: 'Banking',
      price: 1298.40,
      prevPrice: 1289.00,
      momentumScore: 84,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'SBIN',
      name: 'State Bank of India',
      sector: 'Banking',
      price: 832.60,
      prevPrice: 825.40,
      momentumScore: 86,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'AXISBANK',
      name: 'Axis Bank Ltd',
      sector: 'Banking',
      price: 1164.20,
      prevPrice: 1170.50,
      momentumScore: 48,
      isSafeToBuy: false,
    ),
    StockItem(
      symbol: 'BAJFINANCE',
      name: 'Bajaj Finance Ltd',
      sector: 'Finance',
      price: 7185.00,
      prevPrice: 7140.00,
      momentumScore: 76,
      isSafeToBuy: true,
    ),
    // IT Services
    StockItem(
      symbol: 'TCS',
      name: 'Tata Consultancy Services',
      sector: 'IT Services',
      price: 4195.50,
      prevPrice: 4172.00,
      momentumScore: 74,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'INFY',
      name: 'Infosys Ltd',
      sector: 'IT Services',
      price: 1892.30,
      prevPrice: 1881.50,
      momentumScore: 79,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'HCLTECH',
      name: 'HCL Technologies Ltd',
      sector: 'IT Services',
      price: 1846.00,
      prevPrice: 1854.20,
      momentumScore: 52,
      isSafeToBuy: false,
    ),
    StockItem(
      symbol: 'WIPRO',
      name: 'Wipro Ltd',
      sector: 'IT Services',
      price: 298.40,
      prevPrice: 301.10,
      momentumScore: 43,
      isSafeToBuy: false,
    ),
    // Energy, Power & Infrastructure
    StockItem(
      symbol: 'RELIANCE',
      name: 'Reliance Industries Ltd',
      sector: 'Energy',
      price: 1284.70,
      prevPrice: 1276.40,
      momentumScore: 83,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'NTPC',
      name: 'NTPC Ltd',
      sector: 'Power',
      price: 368.50,
      prevPrice: 365.20,
      momentumScore: 77,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'POWERGRID',
      name: 'Power Grid Corp of India',
      sector: 'Power',
      price: 318.20,
      prevPrice: 315.80,
      momentumScore: 71,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'LT',
      name: 'Larsen & Toubro Ltd',
      sector: 'Infrastructure',
      price: 3645.00,
      prevPrice: 3620.00,
      momentumScore: 78,
      isSafeToBuy: true,
    ),
    // Metals & Auto
    StockItem(
      symbol: 'TATASTEEL',
      name: 'Tata Steel Ltd',
      sector: 'Metals',
      price: 148.50,
      prevPrice: 147.20,
      momentumScore: 82,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'TATAMOTORS',
      name: 'Tata Motors Ltd',
      sector: 'Auto',
      price: 788.90,
      prevPrice: 796.40,
      momentumScore: 39,
      isSafeToBuy: false,
    ),
    StockItem(
      symbol: 'M&M',
      name: 'Mahindra & Mahindra Ltd',
      sector: 'Auto',
      price: 3042.60,
      prevPrice: 3015.00,
      momentumScore: 85,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'HINDALCO',
      name: 'Hindalco Industries Ltd',
      sector: 'Metals',
      price: 648.30,
      prevPrice: 653.10,
      momentumScore: 46,
      isSafeToBuy: false,
    ),
    // FMCG, Telecom & Pharma
    StockItem(
      symbol: 'ITC',
      name: 'ITC Ltd',
      sector: 'FMCG',
      price: 476.80,
      prevPrice: 473.50,
      momentumScore: 75,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'BHARTIARTL',
      name: 'Bharti Airtel Ltd',
      sector: 'Telecom',
      price: 1624.50,
      prevPrice: 1612.00,
      momentumScore: 80,
      isSafeToBuy: true,
    ),
    StockItem(
      symbol: 'SUNPHARMA',
      name: 'Sun Pharmaceutical Ind.',
      sector: 'Pharma',
      price: 1812.40,
      prevPrice: 1821.00,
      momentumScore: 44,
      isSafeToBuy: false,
    ),
  ];
}

class TradingHomeScreen extends StatefulWidget {
  final AppLang lang;
  final ValueChanged<AppLang> onLangChanged;

  const TradingHomeScreen({
    super.key,
    required this.lang,
    required this.onLangChanged,
  });

  @override
  State<TradingHomeScreen> createState() => _TradingHomeScreenState();
}

class _TradingHomeScreenState extends State<TradingHomeScreen> {
  int _selectedTab = 0;
  double _selectedBudget = 500.0;
  double _walletBalance = 500.0;
  double _totalDailyPnl = 0.0;
  double _calcCapital = 500.0;
  bool _isBotRunning = false;
  String _statusKey = 'idle';
  SignalFilter _signalFilter = SignalFilter.all;
  String _searchQuery = '';

  bool _kiteBackendConfigured = false;
  bool _checkingBackend = false;

  ActivePosition? _activePosition;
  final List<TradeRecord> _tradeHistory = [];
  late List<StockItem> _marketStocks;
  Timer? _marketTimer;
  final Random _random = Random();
  final TextEditingController _customAmountCtrl = TextEditingController();
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _marketStocks = buildTop20NiftyStocks();
    _checkKiteBackendStatus();
  }

  @override
  void dispose() {
    _marketTimer?.cancel();
    _customAmountCtrl.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _checkKiteBackendStatus() async {
    setState(() => _checkingBackend = true);
    try {
      final uri = Uri.parse('$kBackendUrl/api/kite/status');
      final response = await http.get(uri).timeout(const Duration(seconds: 6));
      if (response.statusCode == 200) {
        final jsonMap = jsonDecode(response.body) as Map<String, dynamic>;
        if (mounted) {
          setState(() {
            _kiteBackendConfigured = jsonMap['connected'] == true;
          });
        }
      }
    } catch (_) {
      // Offline or unreachable backend: simulator continues locally
    } finally {
      if (mounted) {
        setState(() => _checkingBackend = false);
      }
    }
  }

  String tr(String key) {
    const Map<String, Map<AppLang, String>> strings = {
      'app_title': {
        AppLang.ta: 'எளிய ஆட்டோ டிரேடிங்',
        AppLang.en: 'Easy Auto Trading',
        AppLang.hi: 'आसान ऑटो ट्रेडिंग',
      },
      'demo_badge': {
        AppLang.ta: 'பாதுகாப்பு பயிற்சி முறை · 2% Stop-Loss & 4% இலக்கு',
        AppLang.en: 'Safe Practice Mode · 2% Stop-Loss & 4% Target',
        AppLang.hi: 'सुरक्षित अभ्यास मोड · 2% स्टॉप-लॉस और 4% लक्ष्य',
      },
      'wallet_label': {
        AppLang.ta: 'தற்போதைய இருப்பு',
        AppLang.en: 'Current Balance',
        AppLang.hi: 'वर्तमान बैलेंस',
      },
      'daily_profit': {
        AppLang.ta: 'இன்றைய லாபம் / நஷ்டம்',
        AppLang.en: "Today's Profit / Loss",
        AppLang.hi: 'आज का लाभ / हानि',
      },
      'choose_budget': {
        AppLang.ta: 'முதலீட்டுத் தொகை (Max ₹1,00,000)',
        AppLang.en: 'Investment Budget (Max ₹1,00,000)',
        AppLang.hi: 'निवेश राशि (अधिकतम ₹1,00,000)',
      },
      'quick_add': {
        AppLang.ta: 'கூடுதல் தொகை சேர்',
        AppLang.en: 'Quick Add Capital',
        AppLang.hi: 'अतिरिक्त राशि जोड़ें',
      },
      'custom_hint': {
        AppLang.ta: 'தொகை (எ.கா. 2500)',
        AppLang.en: 'Amount (e.g. 2500)',
        AppLang.hi: 'राशि (जैसे 2500)',
      },
      'add_btn': {
        AppLang.ta: 'சேர்',
        AppLang.en: 'Add',
        AppLang.hi: 'जोड़ें',
      },
      'reset_btn': {
        AppLang.ta: 'மீட்டமை',
        AppLang.en: 'Reset',
        AppLang.hi: 'रीसेट',
      },
      'start_bot': {
        AppLang.ta: 'ஆட்டோ டிரேட் தொடங்கு',
        AppLang.en: 'Start Auto Trade',
        AppLang.hi: 'ऑटो ट्रेड शुरू करें',
      },
      'stop_bot': {
        AppLang.ta: 'ஆட்டோ டிரேட் நிறுத்து',
        AppLang.en: 'Stop Auto Trade',
        AppLang.hi: 'ऑटो ट्रेड रोकें',
      },
      'status_idle': {
        AppLang.ta: 'தயார் நிலையில் உள்ளது. தொடங்க பட்டனை அழுத்தவும்.',
        AppLang.en: 'Ready. Press Start to let the system trade safely.',
        AppLang.hi: 'तैयार है। सुरक्षित ट्रेड शुरू करने के लिए बटन दबाएं।',
      },
      'status_scanning': {
        AppLang.ta: '20 NIFTY 50 பங்குகளை ஆய்வு செய்கிறது...',
        AppLang.en: 'Scanning 20 NIFTY 50 blue-chip stocks...',
        AppLang.hi: '20 NIFTY 50 ब्लू-चिप शेयरों का विश्लेषण हो रहा है...',
      },
      'status_holding': {
        AppLang.ta: 'பங்கு வாங்கப்பட்டது! 2% Stop-Loss பாதுகாப்பு இயக்கத்தில் உள்ளது.',
        AppLang.en: 'Stock bought! Auto 2% Stop-Loss protection is active.',
        AppLang.hi: 'शेयर खरीदा गया! ऑटो 2% स्टॉप-लॉस सुरक्षा चालू है।',
      },
      'active_trade': {
        AppLang.ta: 'நடப்பில் உள்ள வர்த்தகம்',
        AppLang.en: 'Active Auto Trade',
        AppLang.hi: 'चालू ऑटो ट्रेड',
      },
      'buy_price': {
        AppLang.ta: 'வாங்கிய விலை',
        AppLang.en: 'Buy Price',
        AppLang.hi: 'खरीद मूल्य',
      },
      'live_price': {
        AppLang.ta: 'தற்போதைய விலை',
        AppLang.en: 'Live Price',
        AppLang.hi: 'वर्तमान मूल्य',
      },
      'stop_loss': {
        AppLang.ta: 'Stop-Loss (2%)',
        AppLang.en: 'Stop-Loss (2%)',
        AppLang.hi: 'स्टॉप-लॉस (2%)',
      },
      'target': {
        AppLang.ta: 'இலக்கு (4%)',
        AppLang.en: 'Target (4%)',
        AppLang.hi: 'लक्ष्य (4%)',
      },
      'exit_now': {
        AppLang.ta: 'இப்போதே விற்கவும்',
        AppLang.en: 'Exit Position',
        AppLang.hi: 'अभी बेचें',
      },
      'ai_scanner': {
        AppLang.ta: 'தானியங்கி சந்தை ஸ்கேனர் (20 NIFTY 50)',
        AppLang.en: 'Auto Market Scanner (20 NIFTY 50)',
        AppLang.hi: 'ऑटो मार्केट स्कैनर (20 NIFTY 50)',
      },
      'search_hint': {
        AppLang.ta: 'பங்கு / துறை தேடு (எ.கா. HDFCBANK, Banking)',
        AppLang.en: 'Search stock or sector (e.g. HDFCBANK, Banking)',
        AppLang.hi: 'शेयर या सेक्टर खोजें (जैसे HDFCBANK, Banking)',
      },
      'filter_all': {
        AppLang.ta: 'அனைத்தும்',
        AppLang.en: 'All',
        AppLang.hi: 'सभी',
      },
      'safe_buy': {
        AppLang.ta: 'வாங்கலாம்',
        AppLang.en: 'Safe to Buy',
        AppLang.hi: 'खरीद सकते हैं',
      },
      'avoid': {
        AppLang.ta: 'தவிர்க்கவும்',
        AppLang.en: 'Avoid',
        AppLang.hi: 'बचें',
      },
      'history_title': {
        AppLang.ta: 'முடிந்த வர்த்தகங்கள்',
        AppLang.en: 'Completed Auto Trades',
        AppLang.hi: 'पूर्ण हुए ऑटो ट्रेड',
      },
      'no_history': {
        AppLang.ta: 'இன்னும் வர்த்தகங்கள் முடியவில்லை.',
        AppLang.en: 'No completed trades yet.',
        AppLang.hi: 'अभी तक कोई ट्रेड पूरा नहीं हुआ है।',
      },
      'reason_target': {
        AppLang.ta: 'லாப இலக்கு (4%) எட்டியதால் விற்கப்பட்டது',
        AppLang.en: 'Sold automatically at 4% Profit Target',
        AppLang.hi: '4% लाभ लक्ष्य पूरा होने पर ऑटो बेचा गया',
      },
      'reason_stoploss': {
        AppLang.ta: 'நஷ்டத்தைத் தடுக்க Stop-Loss (2%) மூலம் விற்கப்பட்டது',
        AppLang.en: 'Sold automatically by 2% Stop-Loss safety',
        AppLang.hi: 'नुकसान रोकने के लिए 2% स्टॉप-लॉस से बेचा गया',
      },
      'reason_manual': {
        AppLang.ta: 'பயனர் மூலம் விற்கப்பட்டது',
        AppLang.en: 'Closed manually by user',
        AppLang.hi: 'उपयोगकर्ता द्वारा बंद किया गया',
      },
      'tab_trade': {
        AppLang.ta: 'ஆட்டோ டிரேட்',
        AppLang.en: 'Auto Trade',
        AppLang.hi: 'ऑटो ट्रेड',
      },
      'tab_learn': {
        AppLang.ta: 'கற்றுக்கொள்',
        AppLang.en: 'Learn',
        AppLang.hi: 'सीखें',
      },
      'learn_title': {
        AppLang.ta: 'எளிமையாகப் புரிந்துகொள்ளுங்கள்',
        AppLang.en: 'Simple Beginner Guide',
        AppLang.hi: 'आसान भाषा में समझें',
      },
      'learn_1_t': {
        AppLang.ta: '1. தானியங்கி வர்த்தகம் என்றால் என்ன?',
        AppLang.en: '1. How does Auto Trading work?',
        AppLang.hi: '1. ऑटो ट्रेडिंग कैसे काम करती है?',
      },
      'learn_1_d': {
        AppLang.ta:
            'நீங்கள் எந்தக் கட்டளையும் கொடுக்கத் தேவையில்லை. மென்பொருள் தானாகவே 20 NIFTY 50 பங்குகளின் வேகத்தை ஆராய்ந்து பாதுகாப்பான பங்கை மட்டும் வாங்கி விற்கும்.',
        AppLang.en:
            'You do not need to enter manual buy/sell orders. The scanner evaluates momentum across 20 top NIFTY 50 stocks and trades only high-probability entries.',
        AppLang.hi:
            'आपको मैनुअल ऑर्डर देने की ज़रूरत नहीं है। स्कैनर 20 NIFTY 50 शेयरों का विश्लेषण कर सुरक्षित शेयर खुद खरीदता व बेचता है।',
      },
      'learn_2_t': {
        AppLang.ta: '2. Stop-Loss உங்கள் பணத்தை எப்படி பாதுகாக்கிறது?',
        AppLang.en: '2. How does Stop-Loss protect your money?',
        AppLang.hi: '2. स्टॉप-लॉस आपके पैसे की सुरक्षा कैसे करता है?',
      },
      'learn_2_d': {
        AppLang.ta:
            'பங்கு விலை எதிர்பாராமல் 2% கீழே சென்றால், ஆப் தானாகவே அதை விற்றுவிடும். இதனால் உங்கள் முதலீடு பெரிய நஷ்டத்திலிருந்து பாதுகாக்கப்படும்.',
        AppLang.en:
            'If a stock drops by 2%, the system exits automatically so your capital never suffers a sudden drawdown.',
        AppLang.hi:
            'यदि शेयर 2% गिरता है, तो सिस्टम तुरंत उसे बेच देता है ताकि आपकी पूंजी बड़े नुकसान से सुरक्षित रहे।',
      },
      'learn_3_t': {
        AppLang.ta: '3. Zerodha Kite நேரலை இணைப்பு பாதுகாப்பு',
        AppLang.en: '3. Secure Zerodha Kite Live Architecture',
        AppLang.hi: '3. सुरक्षित Zerodha Kite लाइव संरचना',
      },
      'learn_3_d': {
        AppLang.ta:
            'உங்கள் Kite API Key மற்றும் Secret எப்போதும் சர்வரில் மட்டுமே பாதுகாப்பாக இருக்கும் (APK கோடில் அல்ல). நேரலை ஆர்டர்கள் பாதுகாப்பான சர்வர் API வழியாகவே இயங்கும்.',
        AppLang.en:
            'Your Kite API Key and Secret stay strictly on your backend server—never hardcoded inside the mobile APK. Live NSE MIS orders route securely through your server.',
        AppLang.hi:
            'आपकी Kite API Key और Secret हमेशा सर्वर पर सुरक्षित रहते हैं (APK में नहीं)। लाइव NSE MIS ऑर्डर सुरक्षित सर्वर API से चलते हैं।',
      },
      'calc_title': {
        AppLang.ta: 'பாதுகாப்பு கணிப்பான் (2% SL & 4% இலக்கு)',
        AppLang.en: 'Protection Calculator (2% SL & 4% Target)',
        AppLang.hi: 'सुरक्षा कैलकुलेटर (2% SL और 4% लक्ष्य)',
      },
      'calc_loss': {
        AppLang.ta: 'அதிகபட்ச நஷ்டம் (-2%)',
        AppLang.en: 'Max Loss (-2%)',
        AppLang.hi: 'अधिकतम हानि (-2%)',
      },
      'calc_gain': {
        AppLang.ta: 'இலக்கு லாபம் (+4%)',
        AppLang.en: 'Target Profit (+4%)',
        AppLang.hi: 'लक्ष्य लाभ (+4%)',
      },
      'backend_status_ok': {
        AppLang.ta: 'Kite சர்வர் தயார் நிலையில் உள்ளது',
        AppLang.en: 'Kite Connect backend configured',
        AppLang.hi: 'Kite Connect सर्वर तैयार है',
      },
      'backend_status_demo': {
        AppLang.ta: 'பயிற்சி முறையில் இயங்குகிறது (Kite Secrets சர்வரில் சேர்க்கலாம்)',
        AppLang.en: 'Running locally in Practice Mode (add Kite Secrets on server for live orders)',
        AppLang.hi: 'अभ्यास मोड में चल रहा है (लाइव ऑर्डर के लिए सर्वर पर Kite Secrets जोड़ें)',
      },
    };
    return strings[key]?[widget.lang] ?? key;
  }

  void _selectBudget(double amount) {
    if (_isBotRunning) return;
    final clamped = amount.clamp(100.0, kMaxBudget);
    setState(() {
      _selectedBudget = clamped;
      _walletBalance = clamped;
      _totalDailyPnl = 0.0;
      _activePosition = null;
      _tradeHistory.clear();
      _statusKey = 'idle';
    });
  }

  void _addCapital(double addAmount) {
    if (_isBotRunning || addAmount <= 0) return;
    final invested = _activePosition?.investedAmount ?? 0.0;
    final currentTotal = _walletBalance + invested;
    final room = kMaxBudget - currentTotal;
    if (room <= 0) return;
    final actualAdd = addAmount > room ? room : addAmount;
    setState(() {
      _walletBalance = double.parse((_walletBalance + actualAdd).toStringAsFixed(2));
      _selectedBudget = (_selectedBudget + actualAdd).clamp(100.0, kMaxBudget);
    });
  }

  void _submitCustomAmount() {
    final raw = _customAmountCtrl.text.replaceAll(',', '').trim();
    final parsed = double.tryParse(raw);
    if (parsed == null || parsed <= 0) return;
    _addCapital(parsed);
    _customAmountCtrl.clear();
    FocusScope.of(context).unfocus();
  }

  void _resetAll() {
    _marketTimer?.cancel();
    setState(() {
      _isBotRunning = false;
      _walletBalance = _selectedBudget;
      _totalDailyPnl = 0.0;
      _activePosition = null;
      _tradeHistory.clear();
      _marketStocks = buildTop20NiftyStocks();
      _statusKey = 'idle';
    });
  }

  void _toggleBot() {
    if (_isBotRunning) {
      _marketTimer?.cancel();
      setState(() {
        _isBotRunning = false;
        _statusKey = 'idle';
      });
    } else {
      if (_activePosition == null && _walletBalance < 10) {
        _walletBalance = _selectedBudget;
        _totalDailyPnl = 0.0;
      }
      setState(() {
        _isBotRunning = true;
        _statusKey = _activePosition == null ? 'scanning' : 'holding';
      });
      _marketTimer = Timer.periodic(const Duration(seconds: 2), (_) {
        _runAutoTradingTick();
      });
    }
  }

  void _runAutoTradingTick() {
    if (!mounted || !_isBotRunning) return;

    setState(() {
      // 1. Update live market prices and momentum scores across all 20 stocks
      for (final stock in _marketStocks) {
        stock.prevPrice = stock.price;
        final deltaPercent = (_random.nextDouble() * 1.8) - 0.8;
        stock.price = double.parse(
          max(1.0, stock.price * (1 + deltaPercent / 100)).toStringAsFixed(2),
        );
        final scoreShift = _random.nextInt(15) - 7;
        stock.momentumScore =
            (stock.momentumScore + scoreShift).clamp(15, 95).toDouble();
        stock.isSafeToBuy = stock.momentumScore >= 65;
      }

      // 2. If no active position, scan and auto-buy the strongest safe stock
      if (_activePosition == null) {
        _statusKey = 'scanning';
        final safeCandidates =
            _marketStocks.where((s) => s.isSafeToBuy).toList();
        if (safeCandidates.isNotEmpty && _walletBalance >= 10) {
          safeCandidates
              .sort((a, b) => b.momentumScore.compareTo(a.momentumScore));
          final chosen = safeCandidates.first;
          final investAmt = _walletBalance;
          final sl = double.parse((chosen.price * 0.98).toStringAsFixed(2));
          final tgt = double.parse((chosen.price * 1.04).toStringAsFixed(2));
          final now = DateTime.now();
          final openedStr =
              '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}:${now.second.toString().padLeft(2, '0')}';

          _walletBalance = 0;
          _activePosition = ActivePosition(
            symbol: chosen.symbol,
            name: chosen.name,
            buyPrice: chosen.price,
            investedAmount: investAmt,
            stopLossPrice: sl,
            targetPrice: tgt,
            openedAt: openedStr,
            currentPrice: chosen.price,
          );
          _statusKey = 'holding';
        }
      } else {
        // 3. Manage active position and enforce rigid 2% Stop-Loss / 4% Target
        final pos = _activePosition!;
        final matchedStock = _marketStocks.firstWhere(
          (s) => s.symbol == pos.symbol,
          orElse: () => _marketStocks.first,
        );
        final move = (_random.nextDouble() * 3.2) - 1.2;
        pos.currentPrice = double.parse(
          max(1.0, pos.currentPrice * (1 + move / 100)).toStringAsFixed(2),
        );
        matchedStock.price = pos.currentPrice;

        if (pos.currentPrice <= pos.stopLossPrice) {
          _closePosition(pos, 'stoploss');
        } else if (pos.currentPrice >= pos.targetPrice) {
          _closePosition(pos, 'target');
        }
      }
    });
  }

  void _closePosition(ActivePosition pos, String reasonKey) {
    final realizedPnl = double.parse(pos.pnlAmount.toStringAsFixed(2));
    final realizedPct = double.parse(pos.pnlPercent.toStringAsFixed(2));
    final returnedCapital =
        double.parse((pos.investedAmount + realizedPnl).toStringAsFixed(2));

    final now = DateTime.now();
    final timeStr =
        '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}:${now.second.toString().padLeft(2, '0')}';

    _walletBalance = returnedCapital;
    _totalDailyPnl =
        double.parse((_totalDailyPnl + realizedPnl).toStringAsFixed(2));
    _tradeHistory.insert(
      0,
      TradeRecord(
        symbol: pos.symbol,
        buyPrice: pos.buyPrice,
        sellPrice: pos.currentPrice,
        pnl: realizedPnl,
        pnlPercent: realizedPct,
        exitReasonKey: reasonKey,
        timeText: timeStr,
      ),
    );
    _activePosition = null;
    _statusKey = _isBotRunning ? 'scanning' : 'idle';
  }

  Widget _buildLangSwitcher() {
    const langs = [
      (AppLang.ta, 'தமிழ்'),
      (AppLang.en, 'EN'),
      (AppLang.hi, 'हिंदी'),
    ];
    return Container(
      margin: const EdgeInsets.only(right: 10),
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: const Color(0xFF095945),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: langs.map((item) {
          final selected = widget.lang == item.$1;
          return GestureDetector(
            onTap: () => widget.onLangChanged(item.$1),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
              decoration: BoxDecoration(
                color: selected ? Colors.white : Colors.transparent,
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                item.$2,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: selected ? const Color(0xFF0D7A5F) : Colors.white,
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFF0D7A5F),
        foregroundColor: Colors.white,
        elevation: 0,
        title: Text(
          tr('app_title'),
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        actions: [_buildLangSwitcher()],
      ),
      body: _selectedTab == 0 ? _buildTradeDashboard() : _buildLearnTab(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedTab,
        onDestinationSelected: (idx) => setState(() => _selectedTab = idx),
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.auto_graph),
            label: tr('tab_trade'),
          ),
          NavigationDestination(
            icon: const Icon(Icons.school_outlined),
            label: tr('tab_learn'),
          ),
        ],
      ),
    );
  }

  Widget _buildTradeDashboard() {
    final displayBalance = _activePosition != null
        ? (_activePosition!.investedAmount + _activePosition!.pnlAmount)
        : _walletBalance;
    final atMaxBudget = displayBalance >= kMaxBudget;

    final safeCount = _marketStocks.where((s) => s.isSafeToBuy).length;
    final avoidCount = _marketStocks.length - safeCount;
    final queryLower = _searchQuery.trim().toLowerCase();
    final filteredStocks = _marketStocks.where((s) {
      if (_signalFilter == SignalFilter.safe && !s.isSafeToBuy) return false;
      if (_signalFilter == SignalFilter.avoid && s.isSafeToBuy) return false;
      if (queryLower.isEmpty) return true;
      return s.symbol.toLowerCase().contains(queryLower) ||
          s.name.toLowerCase().contains(queryLower) ||
          s.sector.toLowerCase().contains(queryLower);
    }).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Practice Banner + Reset
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: const Color(0xFFE7F5F0),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFF0D7A5F).withOpacity(0.35)),
          ),
          child: Row(
            children: [
              const Icon(Icons.verified_user,
                  color: Color(0xFF0D7A5F), size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  tr('demo_badge'),
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF095945),
                  ),
                ),
              ),
              TextButton.icon(
                onPressed: _resetAll,
                icon: const Icon(Icons.refresh, size: 16),
                label: Text(tr('reset_btn')),
                style: TextButton.styleFrom(
                  foregroundColor: const Color(0xFF095945),
                  visualDensity: VisualDensity.compact,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Balance & Daily P&L Card
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: Color(0xFFE2E8E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr('wallet_label'),
                            style: const TextStyle(
                              color: Color(0xFF64706B),
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '₹${formatInr(displayBalance)}',
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF111917),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(width: 1, height: 40, color: const Color(0xFFEBF0EE)),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr('daily_profit'),
                            style: const TextStyle(
                              color: Color(0xFF64706B),
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${_totalDailyPnl >= 0 ? '+' : '-'}₹${formatInr(_totalDailyPnl.abs())}',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: _totalDailyPnl >= 0
                                  ? const Color(0xFF15803D)
                                  : const Color(0xFFDC2626),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 24, color: Color(0xFFEBF0EE)),

                // Base Budget Presets (₹100, ₹500, ₹1,000, ₹10,000)
                Text(
                  tr('choose_budget'),
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                    color: Color(0xFF111917),
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: kBasePresets.map((amt) {
                    final selected = _selectedBudget.round() == amt.round();
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(
                            right: amt == kBasePresets.last ? 0 : 6),
                        child: OutlinedButton(
                          onPressed:
                              _isBotRunning ? null : () => _selectBudget(amt),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            backgroundColor: selected
                                ? const Color(0xFF0D7A5F)
                                : const Color(0xFFF8FAF9),
                            foregroundColor: selected
                                ? Colors.white
                                : const Color(0xFF111917),
                            side: BorderSide(
                              color: selected
                                  ? const Color(0xFF0D7A5F)
                                  : const Color(0xFFD5DFDB),
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          child: Text(
                            '₹${formatInr(amt, decimals: 0)}',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),

                // Quick Add Multipliers (+₹500, +₹1,000, +₹10,000, +₹50,000)
                Text(
                  tr('quick_add'),
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF52605B),
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: kAddIncrements.map((inc) {
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(
                            right: inc == kAddIncrements.last ? 0 : 6),
                        child: OutlinedButton(
                          onPressed: (_isBotRunning || atMaxBudget)
                              ? null
                              : () => _addCapital(inc),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            foregroundColor: const Color(0xFF0D7A5F),
                            side: const BorderSide(color: Color(0xFFD5DFDB)),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          child: Text(
                            '+₹${formatInr(inc, decimals: 0)}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 10),

                // Custom Amount Input + Add Button
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _customAmountCtrl,
                        enabled: !_isBotRunning && !atMaxBudget,
                        keyboardType: TextInputType.number,
                        onSubmitted: (_) => _submitCustomAmount(),
                        decoration: InputDecoration(
                          prefixText: '₹ ',
                          hintText: tr('custom_hint'),
                          isDense: true,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 10),
                          filled: true,
                          fillColor: const Color(0xFFF8FAF9),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(8),
                            borderSide:
                                const BorderSide(color: Color(0xFFD5DFDB)),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton.icon(
                      onPressed: (_isBotRunning || atMaxBudget)
                          ? null
                          : _submitCustomAmount,
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(tr('add_btn')),
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0D7A5F),
                        padding: const EdgeInsets.symmetric(
                            horizontal: 14, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // Start / Stop Auto Trade Button
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: FilledButton.icon(
                    onPressed: _toggleBot,
                    style: FilledButton.styleFrom(
                      backgroundColor: _isBotRunning
                          ? const Color(0xFFDC2626)
                          : const Color(0xFF0D7A5F),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    icon: Icon(_isBotRunning ? Icons.stop : Icons.play_arrow),
                    label: Text(
                      _isBotRunning ? tr('stop_bot') : tr('start_bot'),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),

                // Live Engine Status
                Row(
                  children: [
                    Icon(
                      _isBotRunning ? Icons.autorenew : Icons.info_outline,
                      size: 16,
                      color: const Color(0xFF0D7A5F),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        tr('status_$_statusKey'),
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF3D4A45),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Active Position Card with Visual Stop-Loss / Target Corridor
        if (_activePosition != null) ...[
          _buildActivePositionCard(_activePosition!),
          const SizedBox(height: 14),
        ],

        // 20 NIFTY 50 Market Scanner
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: Color(0xFFE2E8E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('ai_scanner'),
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 15,
                    color: Color(0xFF111917),
                  ),
                ),
                const SizedBox(height: 10),

                // Filter Tabs
                Row(
                  children: [
                    _buildFilterChip(
                      SignalFilter.all,
                      '${tr('filter_all')} (${_marketStocks.length})',
                    ),
                    const SizedBox(width: 6),
                    _buildFilterChip(
                      SignalFilter.safe,
                      '${tr('safe_buy')} ($safeCount)',
                    ),
                    const SizedBox(width: 6),
                    _buildFilterChip(
                      SignalFilter.avoid,
                      '${tr('avoid')} ($avoidCount)',
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                // Search Box
                TextField(
                  controller: _searchCtrl,
                  onChanged: (val) => setState(() => _searchQuery = val),
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.search, size: 18),
                    hintText: tr('search_hint'),
                    isDense: true,
                    filled: true,
                    fillColor: const Color(0xFFF8FAF9),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                      borderSide: const BorderSide(color: Color(0xFFE2E8E5)),
                    ),
                  ),
                ),
                const SizedBox(height: 8),

                // Stock Rows
                ...filteredStocks.map((stock) {
                  final isUp = stock.changePercent >= 0;
                  final isHeld = _activePosition?.symbol == stock.symbol;
                  return Container(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    decoration: BoxDecoration(
                      color: isHeld ? const Color(0xFFFFFDF5) : null,
                      border: const Border(
                        bottom: BorderSide(color: Color(0xFFF0F3F1)),
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          flex: 4,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                stock.symbol,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13,
                                ),
                              ),
                              Text(
                                '${stock.name} · ${stock.sector}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: Color(0xFF64706B),
                                ),
                              ),
                            ],
                          ),
                        ),
                        Expanded(
                          flex: 3,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                '₹${formatInr(stock.price)}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 13,
                                ),
                              ),
                              Text(
                                '${isUp ? '+' : ''}${stock.changePercent.toStringAsFixed(2)}%',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: isUp
                                      ? const Color(0xFF15803D)
                                      : const Color(0xFFDC2626),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        SizedBox(
                          width: 84,
                          child: Text(
                            stock.isSafeToBuy ? tr('safe_buy') : tr('avoid'),
                            textAlign: TextAlign.right,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: stock.isSafeToBuy
                                  ? const Color(0xFF15803D)
                                  : const Color(0xFFDC2626),
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Completed Auto Trades History
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: Color(0xFFE2E8E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('history_title'),
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 8),
                if (_tradeHistory.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      tr('no_history'),
                      style: const TextStyle(
                        color: Color(0xFF64706B),
                        fontSize: 13,
                      ),
                    ),
                  )
                else
                  ..._tradeHistory.map((rec) {
                    final isProfit = rec.pnl >= 0;
                    return ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        isProfit ? Icons.check_circle : Icons.shield,
                        color: isProfit
                            ? const Color(0xFF15803D)
                            : const Color(0xFFD97706),
                      ),
                      title: Text(
                        '${rec.symbol} · ${rec.timeText}',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                        ),
                      ),
                      subtitle: Text(
                        tr('reason_${rec.exitReasonKey}'),
                        style: const TextStyle(fontSize: 12),
                      ),
                      trailing: Text(
                        '${isProfit ? '+' : '-'}₹${formatInr(rec.pnl.abs())}',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                          color: isProfit
                              ? const Color(0xFF15803D)
                              : const Color(0xFFDC2626),
                        ),
                      ),
                    );
                  }),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(SignalFilter filter, String label) {
    final active = _signalFilter == filter;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _signalFilter = filter),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 7),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: active ? const Color(0xFF0D7A5F) : const Color(0xFFF1F5F3),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: active ? Colors.white : const Color(0xFF3D4A45),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActivePositionCard(ActivePosition pos) {
    final isProfit = pos.pnlAmount >= 0;
    final span = pos.targetPrice - pos.stopLossPrice;
    final progress = span > 0
        ? ((pos.currentPrice - pos.stopLossPrice) / span).clamp(0.0, 1.0)
        : 0.33;

    return Card(
      elevation: 0,
      color: const Color(0xFFFFFDF7),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFFD8C798)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${tr('active_trade')} · ${pos.openedAt}',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF8C6200),
                      ),
                    ),
                    Text(
                      pos.symbol,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                Text(
                  '${isProfit ? '+' : '-'}₹${formatInr(pos.pnlAmount.abs())} (${isProfit ? '+' : ''}${pos.pnlPercent.toStringAsFixed(2)}%)',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                    color: isProfit
                        ? const Color(0xFF15803D)
                        : const Color(0xFFDC2626),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 8,
                backgroundColor: const Color(0xFFEFE9D8),
                color: isProfit
                    ? const Color(0xFF15803D)
                    : const Color(0xFFDC2626),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${tr('buy_price')}: ₹${formatInr(pos.buyPrice)}',
                  style: const TextStyle(fontSize: 12),
                ),
                Text(
                  '${tr('live_price')}: ₹${formatInr(pos.currentPrice)}',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${tr('stop_loss')}: ₹${formatInr(pos.stopLossPrice)}',
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFFDC2626),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  '${tr('target')}: ₹${formatInr(pos.targetPrice)}',
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF15803D),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerRight,
              child: OutlinedButton(
                onPressed: () {
                  setState(() => _closePosition(pos, 'manual'));
                },
                style: OutlinedButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  foregroundColor: const Color(0xFF5C460E),
                  side: const BorderSide(color: Color(0xFFD8C798)),
                ),
                child: Text(tr('exit_now')),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLearnTab() {
    final items = [
      (tr('learn_1_t'), tr('learn_1_d')),
      (tr('learn_2_t'), tr('learn_2_d')),
      (tr('learn_3_t'), tr('learn_3_d')),
    ];
    const calcAmounts = [100.0, 500.0, 1000.0, 10000.0, 100000.0];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          tr('learn_title'),
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),
        ...items.map(
          (item) => Card(
            elevation: 0,
            color: Colors.white,
            margin: const EdgeInsets.only(bottom: 12),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE2E8E5)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.$1,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF0D7A5F),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    item.$2,
                    style: const TextStyle(fontSize: 13.5, height: 1.5),
                  ),
                ],
              ),
            ),
          ),
        ),

        // Interactive 2% SL / 4% Target Calculator
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE2E8E5)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('calc_title'),
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: calcAmounts.map((amt) {
                    final selected = _calcCapital == amt;
                    return ChoiceChip(
                      label: Text('₹${formatInr(amt, decimals: 0)}'),
                      selected: selected,
                      selectedColor: const Color(0xFF0D7A5F),
                      labelStyle: TextStyle(
                        color: selected ? Colors.white : Colors.black87,
                        fontWeight: FontWeight.w600,
                      ),
                      onSelected: (_) => setState(() => _calcCapital = amt),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr('calc_loss'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: Color(0xFFDC2626),
                            ),
                          ),
                          Text(
                            '-₹${formatInr(_calcCapital * 0.02)}',
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFFDC2626),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr('calc_gain'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: Color(0xFF15803D),
                            ),
                          ),
                          Text(
                            '+₹${formatInr(_calcCapital * 0.04)}',
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF15803D),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Server Backend Connectivity Info
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE2E8E5)),
          ),
          child: ListTile(
            leading: Icon(
              _kiteBackendConfigured ? Icons.cloud_done : Icons.cloud_queue,
              color: const Color(0xFF0D7A5F),
            ),
            title: Text(
              _kiteBackendConfigured
                  ? tr('backend_status_ok')
                  : tr('backend_status_demo'),
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            ),
            trailing: IconButton(
              icon: _checkingBackend
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.refresh),
              onPressed: _checkingBackend ? null : _checkKiteBackendStatus,
            ),
          ),
        ),
      ],
    );
  }
}
