import { getLayoutRecipe } from './layoutRecipes';

export type TemplateLayoutId = string;

export interface LandingTemplatePreset {
  id: string;
  templateId: TemplateLayoutId;
  styleTag: string;
  name: string;
  category: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  ctaBgColor: string;
  price: number;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  benefitsTitle: string;
  benefitsList: string[];
  comparisonTitle: string;
  ourTitle: string;
  ourPoints: string[];
  othersTitle: string;
  othersPoints: string[];
}

export function isLightHex(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

export function safeTextOn(bgHex: string): string {
  return isLightHex(bgHex) ? '#111827' : '#ffffff';
}

export function safeAccentOn(bgHex: string, accentHex: string): string {
  return isLightHex(bgHex) === isLightHex(accentHex)
    ? isLightHex(bgHex)
      ? '#111827'
      : '#ffffff'
    : accentHex;
}

export const LANDING_TEMPLATES: LandingTemplatePreset[] = [
  {
    id: 'lp-01',
    templateId: 'lp-01',
    styleTag: getLayoutRecipe('lp-01').label,
    name: 'Herbal Offer & Wave (LP-01)',
    category: 'হেলথ ও হার্বাল',
    description: getLayoutRecipe('lp-01').description,
    primaryColor: '#008a3b',
    accentColor: '#fde047',
    ctaBgColor: '#dc2626',
    price: 950,
    heroTitle: 'গ্যাস্ট্রিক থেকে স্থায়ীভাবে মুক্তি নিন',
    heroSubtitle:
      '১০০% প্রাকৃতিক ভেষজ উপাদানে তৈরি — নিয়মিত ব্যবহারে গ্যাস্ট্রিক, বুক জ্বালাপোড়া ও বদহজম থেকে স্থায়ী সমাধান।',
    heroCtaText: 'অর্ডার করুন',
    benefitsTitle: 'কেন আপনি আমাদের প্রোডাক্টটি কিনবেন?',
    benefitsList: [
      'সেবনের কয়েক মিনিটের মধ্যেই পেটের গ্যাস ও অস্বস্তি দূর করে',
      'নিয়ম অনুযায়ী সেবনে দীর্ঘস্থায়ী সমাধান নিশ্চিত করে',
      '১০০% প্রাকৃতিক ভেষজ উপাদান, কোনো পার্শ্বপ্রতিক্রিয়া নেই',
      'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
    ],
    comparisonTitle: 'সম্মানিত গ্রাহকদের আস্থা ও পার্থক্য',
    ourTitle: 'আমাদের প্রোডাক্ট',
    ourPoints: [
      '১০০% প্রাকৃতিক ভেষজ ফর্মুলা',
      'ল্যাব টেস্টেড ও স্বাস্থ্যসম্মত প্যাকেজিং',
      'হাজার হাজার সন্তুষ্ট গ্রাহকের রিভিউ',
    ],
    othersTitle: 'সাধারণ পণ্য',
    othersPoints: [
      'সাময়িক উপশম, স্থায়ী সমাধান নেই',
      'কেমিক্যাল ও পার্শ্বপ্রতিক্রিয়ার ঝুঁকি',
      'মানের কোনো নিশ্চয়তা নেই',
    ],
  },
  {
    id: 'lp-02',
    templateId: 'lp-02',
    styleTag: getLayoutRecipe('lp-02').label,
    name: 'White Flash Countdown (LP-02)',
    category: 'অর্গানিক ও ফুড',
    description: getLayoutRecipe('lp-02').description,
    primaryColor: '#009900',
    accentColor: '#fde047',
    ctaBgColor: '#dc2626',
    price: 900,
    heroTitle: 'বিচি মুক্ত প্রিমিয়াম সিডলেস খেজুর',
    heroSubtitle:
      'এক টাকাও অগ্রিম পেমেন্ট ছাড়া অর্ডার করুন! ডেলিভারি ম্যানের সামনে খুলে চেক করে তারপর টাকা দিন।',
    heroCtaText: 'অর্ডার করতে চাই',
    benefitsTitle: 'বিচি মুক্ত সিডলেস খেজুর কেন খাবেন?',
    benefitsList: [
      'প্রতিটি খেজুর বাছাইকৃত ও সম্পূর্ণ বিচিমুক্ত',
      'কোনো প্রকার চিনি বা প্রিজারভেটিভ মেশানো নেই',
      'শরীরের রোগ প্রতিরোধ ক্ষমতা ও তাৎক্ষণিক শক্তি জোগায়',
      '১ টাকাও অগ্রিম ছাড়াই সারা দেশে হোম ডেলিভারি',
    ],
    comparisonTitle: 'আমাদের কাছে কেনো কিনবেন?',
    ourTitle: 'আমাদের প্রিমিয়াম কোয়ালিটি',
    ourPoints: [
      'একদম ফ্রেশ ও নরম সিজনাল স্টক',
      'ফুড-গ্রেড সিলড প্যাকেজিং',
      'পছন্দ না হলে রিটার্নের সুবিধা',
    ],
    othersTitle: 'খোলা বাজারের পণ্য',
    othersPoints: [
      'শুকনো ও পুরনো স্টকের ঝুঁকি',
      'ধুলোবালি ও খোলা অবস্থায় সংরক্ষণ',
      'ওজন ও মানে গরমিল থাকার সম্ভাবনা',
    ],
  },
  {
    id: 'lp-03',
    templateId: 'lp-03',
    styleTag: getLayoutRecipe('lp-03').label,
    name: 'Maroon & Gold Authority (LP-03)',
    category: 'সুপারফুড ও ফুড',
    description: getLayoutRecipe('lp-03').description,
    primaryColor: '#5e112e',
    accentColor: '#f5c518',
    ctaBgColor: '#e11d48',
    price: 500,
    heroTitle: 'ওষুধ ছাড়া উচ্চ রক্তচাপ নিয়ন্ত্রণের গ্যারান্টি',
    heroSubtitle:
      'বিটরুটে পর্যাপ্ত পরিমাণে ভিটামিন এ, ভিটামিন কে, আয়রন, পটাশিয়াম ও প্রয়োজনীয় পুষ্টি উপাদান পাওয়া যায়।',
    heroCtaText: 'অর্ডার করুন',
    benefitsTitle: 'বিটরুটের উপকারিতা',
    benefitsList: [
      'ফ্যাটি লিভার ভালো রাখতে সহায়তা করে',
      'উচ্চ রক্তচাপ এবং রক্তে শর্করার মাত্রা নিয়ন্ত্রণ করে',
      'স্মৃতিশক্তি বাড়াতে ও হৃদরোগের ঝুঁকি কমাতে সাহায্য করে',
      'রোগ প্রতিরোধ ক্ষমতা বৃদ্ধি করে ও শরীর সতেজ রাখে',
    ],
    comparisonTitle: 'আমরা VS অন্যান্য',
    ourTitle: 'আমাদের বিটরুট',
    ourPoints: [
      'কাঁচা বিটরুট এর রস থেকে পাউডার করা হয়েছে',
      'প্রাকৃতিক লাল রঙ ও মিষ্টি-মাটির ঘ্রাণ',
      'সঠিকভাবে প্যাকেজিংয়ের ফলে দীর্ঘস্থায়ী',
    ],
    othersTitle: 'বাজারের অন্যান্য বিটরুট',
    othersPoints: [
      'কৃত্রিম রঙ বা প্রিজারভেটিভ মেশানো হয়',
      'কৃত্রিম রঙের কারণে অস্বাভাবিক উজ্জ্বল',
      'অনেক সময় আর্দ্রতা ধরে রাখে, দ্রুত নষ্ট হয়',
    ],
  },
  {
    id: 'lp-04',
    templateId: 'lp-04',
    styleTag: getLayoutRecipe('lp-04').label,
    name: 'Dark Tech Spotlight (LP-04)',
    category: 'ইলেকট্রনিক্স ও গ্যাজেট',
    description: getLayoutRecipe('lp-04').description,
    primaryColor: '#0f172a',
    accentColor: '#38bdf8',
    ctaBgColor: '#2563eb',
    price: 2490,
    heroTitle: 'ডিপ বেস ও ওয়াটারপ্রুফ ব্লুটুথ স্পিকার (২০W)',
    heroSubtitle:
      '৩৬০° সারাউন্ড সাউন্ড, ১২ ঘণ্টা নন-স্টপ ব্যাটারি ব্যাকআপ এবং ফাস্ট টাইপ-সি চার্জিং সাপোর্ট।',
    heroCtaText: 'এখনই অর্ডার করুন',
    benefitsTitle: 'সাউন্ড ও বিল্ড কোয়ালিটি',
    benefitsList: [
      '২০W পাওয়ারফুল ডিপ বেস ও ক্রিস্টাল ক্লিয়ার অডিও',
      'ব্লুটুথ ৫.৩ আল্ট্রা-স্টেবল কানেকশন রেঞ্জ',
      'IPX6 ওয়াটারপ্রুফ ও শক-প্রুফ বডি ডিজাইন',
      'অফিশিয়াল ৬ মাসের ওয়ারেন্টি কার্ড সহ ডেলিভারি',
    ],
    comparisonTitle: 'তুলনামূলক পার্থক্য',
    ourTitle: 'আমাদের স্মার্ট স্পিকার',
    ourPoints: [
      'অরিজিনাল ব্র্যান্ড চিপসেট ও দীর্ঘস্থায়ী ব্যাটারি',
      'ফুল ভলিউমেও সাউন্ড ফাটে না',
      'অফিশিয়াল ওয়ারেন্টি ও সাপোর্ট',
    ],
    othersTitle: 'লোকাল কপি স্পিকার',
    othersPoints: [
      'ভলিউম বাড়ালে সাউন্ড নষ্ট হয়ে যায়',
      '১-২ ঘণ্টার মধ্যেই চার্জ শেষ',
      'কোনো ওয়ারেন্টি বা সার্ভিস সাপোর্ট নেই',
    ],
  },
  {
    id: 'lp-05',
    templateId: 'lp-05',
    styleTag: getLayoutRecipe('lp-05').label,
    name: 'Boutique Editorial (LP-05)',
    category: 'ফ্যাশন ও লাইফস্টাইল',
    description: getLayoutRecipe('lp-05').description,
    primaryColor: '#7c2d12',
    accentColor: '#d97706',
    ctaBgColor: '#9a3412',
    price: 1850,
    heroTitle: 'হ্যান্ডলুম ঢাকাই জামদানি ও এক্সক্লুসিভ থ্রি-পিস',
    heroSubtitle:
      'নিখুঁত কারুকাজ ও আরামদায়ক সুতি কাপড়ে তৈরি উৎসব ও দৈনন্দিন ব্যবহারের সেরা কালেকশন।',
    heroCtaText: 'সংগ্রহ করুন',
    benefitsTitle: 'কালেকশনের বিশেষত্ব',
    benefitsList: [
      '১০০% আরামদায়ক প্রিমিয়াম কটন ও সফট ফ্যাব্রিক',
      'রঙ পাকা ও ধোয়ার পর নষ্ট হওয়ার কোনো ভয় নেই',
      'নিখুঁত সেলাই ও এক্সক্লুসিভ ডিজাইন ফিনিশিং',
      'সারা দেশে ক্যাশ অন ডেলিভারিতে সহজেই অর্ডার',
    ],
    comparisonTitle: 'কেন আমাদের বুটিক কালেকশন?',
    ourTitle: 'আমাদের অরিজিনাল কালেকশন',
    ourPoints: [
      'অরিজিনাল কালার ও প্রিমিয়াম থ্রেড ওয়ার্ক',
      'পারফেক্ট সাইজ ও পর্যাপ্ত কাপড়ের পরিমাপ',
      'ছবির সাথে ১০০% মিল থাকার গ্যারান্টি',
    ],
    othersTitle: 'সস্তা রেপ্লিকা',
    othersPoints: [
      'পাতলা ও নিম্নমানের কাপড়',
      'প্রথম ধোয়াতেই রঙ উঠে যায়',
      'ছবির সাথে বাস্তবের কোনো মিল থাকে না',
    ],
  },
];
