// Keyword → Category mapping for Indian merchants and transaction descriptions

interface CategoryMapping {
  keywords: string[];
  categoryName: string;
  confidence: number;
}

const EXPENSE_MAPPINGS: CategoryMapping[] = [
  // Food & Dining
  {
    keywords: ['swiggy', 'zomato', 'uber eats', 'dunzo food', 'dominos', 'domino',
               'pizza hut', 'mcdonalds', 'mcdonald', 'kfc', 'burger king', 'subway',
               'starbucks', 'cafe coffee day', 'ccd', 'barbeque nation', 'box8',
               'freshmenu', 'faasos', 'behrouz', 'biryani by kilo', 'licious',
               'eat.fit', 'eatfit', 'innerchef', 'restaurant', 'hotel', 'dhaba',
               'food', 'dining', 'kitchen', 'café', 'cafe', 'bakery', 'biryani',
               'thali', 'lunch', 'dinner', 'breakfast', 'snack'],
    categoryName: 'Food & Dining',
    confidence: 0.9,
  },
  // Transport
  {
    keywords: ['ola', 'uber', 'rapido', 'yulu', 'bounce', 'vogo', 'metro',
               'irctc', 'indian railway', 'railways', 'makemytrip rail',
               'redbus', 'abhibus', 'msrtc', 'ksrtc', 'dtc', 'bmtc',
               'petrol', 'fuel', 'diesel', 'hp petrol', 'bharat petroleum',
               'iocl', 'indian oil', 'hp pump', 'bpcl', 'parking', 'fastag',
               'toll', 'taxi', 'cab', 'auto', 'rickshaw', 'bus', 'train',
               'flight', 'indigo', 'air india', 'spicejet', 'vistara', 'goair',
               'akasa air', 'airport', 'transport', 'travel pass'],
    categoryName: 'Transport',
    confidence: 0.9,
  },
  // Shopping
  {
    keywords: ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'meesho',
               'snapdeal', 'shopclues', 'tatacliq', 'reliance digital',
               'croma', 'vijay sales', 'sangeetha', 'poorvika', 'lg',
               'samsung', 'apple store', 'jio store', 'decathlon', 'zara',
               'h&m', 'westside', 'lifestyle', 'pantaloons', 'shoppers stop',
               'max fashion', 'bata', 'metro shoes', 'mochi', 'liberty shoes',
               'fabindia', 'tanishq', 'kalyan jewellers', 'malabar gold',
               'shopping', 'purchase', 'order', 'delivery'],
    categoryName: 'Shopping',
    confidence: 0.85,
  },
  // Entertainment
  {
    keywords: ['netflix', 'hotstar', 'disney+ hotstar', 'amazon prime',
               'prime video', 'zee5', 'sonyliv', 'voot', 'altbalaji',
               'erosnow', 'spotify', 'gaana', 'wynk', 'jiosaavn',
               'youtube premium', 'bookmyshow', 'paytm movies', 'pvr',
               'inox', 'cinepolis', 'carnival cinemas', 'gaming', 'steam',
               'playstation', 'xbox', 'google play games', 'entertainment',
               'subscription', 'ott', 'movie', 'theatre', 'concert'],
    categoryName: 'Entertainment',
    confidence: 0.9,
  },
  // Health
  {
    keywords: ['apollo pharmacy', 'medplus', '1mg', 'pharmeasy', 'netmeds',
               'tata 1mg', 'practo', 'lybrate', 'mfine', 'healthians',
               'thyrocare', 'dr lal path', 'metropolis', 'max hospital',
               'fortis', 'aiims', 'apollo hospital', 'manipal hospital',
               'columbia asia', 'narayana health', 'pharmacy', 'medical',
               'medicine', 'hospital', 'clinic', 'doctor', 'health',
               'diagnostic', 'lab test', 'pathology', 'chemist', 'dental',
               'gym', 'fitness', 'cult.fit', 'cultfit', 'gold\'s gym',
               'anytime fitness', 'yoga', 'physiotherapy'],
    categoryName: 'Health',
    confidence: 0.9,
  },
  // Bills & Utilities
  {
    keywords: ['jio', 'airtel', 'vi', 'vodafone', 'idea', 'bsnl',
               'act fibernet', 'hathway', 'tata sky', 'dish tv', 'd2h',
               'sun direct', 'videocon d2h', 'electricity', 'bescom',
               'msedcl', 'tata power', 'adani electricity', 'bses',
               'mahadiscom', 'water bill', 'bwssb', 'gas bill', 'igl',
               'mgl', 'gas agency', 'broadband', 'wifi', 'internet',
               'recharge', 'bill payment', 'postpaid', 'dth', 'cable',
               'utility', 'municipal', 'property tax', 'house tax'],
    categoryName: 'Bills & Utilities',
    confidence: 0.9,
  },
  // Groceries
  {
    keywords: ['bigbasket', 'grofers', 'blinkit', 'swiggy instamart',
               'zepto', 'dunzo', 'jiomart', 'dmart', 'more supermarket',
               'reliance fresh', 'reliance smart', 'spencers', 'nilgiris',
               'star bazaar', 'big bazaar', 'easyday', 'nature\'s basket',
               'hypercity', 'wholesale', 'vegetables', 'fruits', 'grocery',
               'supermarket', 'kirana', 'provision', 'dairy', 'milk'],
    categoryName: 'Groceries',
    confidence: 0.88,
  },
  // Education
  {
    keywords: ['byjus', 'byju', 'vedantu', 'unacademy', 'coursera',
               'udemy', 'skillshare', 'linkedin learning', 'upgrad',
               'simplilearn', 'whithatjr', 'topper', 'meritnation',
               'school fees', 'college fees', 'university fee', 'tuition',
               'coaching', 'institute', 'certification', 'exam fee',
               'books', 'stationery', 'education', 'course', 'learning'],
    categoryName: 'Education',
    confidence: 0.88,
  },
  // Investment
  {
    keywords: ['zerodha', 'groww', 'upstox', 'angel broking', 'angel one',
               'icici direct', 'hdfc securities', 'kotak securities',
               'motilal oswal', 'sharekhan', 'edelweiss', 'nse', 'bse',
               'mutual fund', 'sip', 'fd', 'fixed deposit', 'ppf',
               'nps', 'elss', 'stocks', 'shares', 'demat', 'investment',
               'gold etf', 'bond', 'liquid fund', 'arbitrage fund'],
    categoryName: 'Investment',
    confidence: 0.92,
  },
  // EMI
  {
    keywords: ['emi', 'loan emi', 'home loan', 'car loan', 'personal loan',
               'education loan', 'bajaj finserv', 'hdfc home', 'lic housing',
               'pnb housing', 'indiabulls housing', 'tata capital',
               'fullerton', 'capital first', 'bajaj finance', 'idfc first',
               'iifl finance', 'muthoot', 'manappuram', 'equated monthly'],
    categoryName: 'EMI',
    confidence: 0.92,
  },
  // Insurance
  {
    keywords: ['lic', 'max life', 'hdfc life', 'icici prudential life',
               'sbi life', 'tata aia', 'bajaj allianz life', 'kotak life',
               'star health', 'care health', 'niva bupa', 'aditya birla health',
               'new india assurance', 'united india insurance', 'oriental insurance',
               'national insurance', 'hdfc ergo', 'bajaj allianz general',
               'icici lombard', 'reliance general', 'insurance', 'premium',
               'policy', 'renewal'],
    categoryName: 'Insurance',
    confidence: 0.92,
  },
];

const INCOME_MAPPINGS: CategoryMapping[] = [
  {
    keywords: ['salary', 'sal credit', 'monthly pay', 'payroll', 'ctc',
               'wages', 'stipend', 'credited by employer', 'paycheck',
               'neft salary', 'salary credit', 'da credit', 'ta credit'],
    categoryName: 'Salary',
    confidence: 0.95,
  },
  {
    keywords: ['freelance', 'client payment', 'project payment', 'consulting fee',
               'professional fee', 'service payment', 'gig payment'],
    categoryName: 'Freelance',
    confidence: 0.85,
  },
  {
    keywords: ['dividend', 'interest credit', 'fd interest', 'rd interest',
               'savings interest', 'bank interest', 'mutual fund dividend',
               'stock dividend', 'return on investment', 'capital gain'],
    categoryName: 'Investment Returns',
    confidence: 0.88,
  },
  {
    keywords: ['rent received', 'rental income', 'house rent', 'property rent',
               'tenant payment', 'pg income'],
    categoryName: 'Rental',
    confidence: 0.9,
  },
  {
    keywords: ['refund', 'cashback', 'reversal', 'money back', 'return credit',
               'dispute credit', 'chargeback', 'reimbursement', 'reimburse'],
    categoryName: 'Refund',
    confidence: 0.88,
  },
];

export interface CategorizationResult {
  categoryName: string;
  confidence: number;
  type: 'income' | 'expense';
}

export function categorizeMerchant(
  merchant: string,
  description: string,
  transactionType: 'income' | 'expense'
): CategorizationResult {
  const searchText = `${merchant} ${description}`.toLowerCase().trim();

  const mappings = transactionType === 'income' ? INCOME_MAPPINGS : EXPENSE_MAPPINGS;

  let bestMatch: CategorizationResult = {
    categoryName: transactionType === 'income' ? 'Other Income' : 'Other',
    confidence: 0.3,
    type: transactionType,
  };

  for (const mapping of mappings) {
    for (const keyword of mapping.keywords) {
      if (searchText.includes(keyword.toLowerCase())) {
        if (mapping.confidence > bestMatch.confidence) {
          bestMatch = {
            categoryName: mapping.categoryName,
            confidence: mapping.confidence,
            type: transactionType,
          };
        }
        break;
      }
    }
  }

  return bestMatch;
}

export function getCategoryIdByName(
  categoryName: string,
  categories: Array<{ id: number; name: string }>
): number | null {
  const cat = categories.find((c) => c.name === categoryName);
  return cat?.id ?? null;
}

export function detectTransactionType(
  smsText: string
): 'income' | 'expense' | null {
  const lower = smsText.toLowerCase();

  const debitKeywords = ['debited', 'debit', 'paid', 'payment', 'purchased',
    'withdrew', 'withdrawal', 'spent', 'charged', 'transferred from'];
  const creditKeywords = ['credited', 'credit', 'received', 'deposited',
    'deposit', 'transferred to', 'refund', 'cashback', 'reversal'];

  for (const kw of debitKeywords) {
    if (lower.includes(kw)) return 'expense';
  }
  for (const kw of creditKeywords) {
    if (lower.includes(kw)) return 'income';
  }

  return null;
}
