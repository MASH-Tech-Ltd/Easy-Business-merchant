export type TemplateArch =
  | 'herbal-wave'
  | 'countdown-flash'
  | 'maroon-authority'
  | 'dark-spotlight'
  | 'boutique-editorial';

export interface TemplateLayoutRecipe {
  arch: TemplateArch;
  label: string;
  description: string;
  header: 'urgency-colon' | 'none' | 'split-pill' | 'dark-minimal' | 'centered-editorial';
}

export const TEMPLATE_RECIPES: Record<string, TemplateLayoutRecipe> = {
  'lp-01': {
    arch: 'herbal-wave',
    label: 'Herbal Offer & Wave',
    description: 'টপ লাল অফার বাটন + ডিজিটাল কাউন্টডাউন, গ্রিন হিরোর ভেতর কার্ড ও ওভারল্যাপিং হোয়াইট পিল কার্ড।',
    header: 'urgency-colon',
  },
  'lp-02': {
    arch: 'countdown-flash',
    label: 'White Flash Countdown',
    description: 'পরিচ্ছন্ন সাদা ব্যাকগ্রাউন্ড, ৪-বক্স কাউন্টডাউন, স্ট্রাইকথ্রু বনাম অফার প্রাইস ও ফুল-উইথ গ্রিন বার।',
    header: 'none',
  },
  'lp-03': {
    arch: 'maroon-authority',
    label: 'Maroon & Gold Authority',
    description: 'মেরুন হিরো + হলুদ হেডলাইন, পেডেস্টাল প্রোডাক্ট, হলুদ-বর্ডার্ড VS কার্ড ও ফ্লোটিং কল বক্স।',
    header: 'split-pill',
  },
  'lp-04': {
    arch: 'dark-spotlight',
    label: 'Dark Tech Spotlight',
    description: 'ডার্ক স্লেট স্পটলাইট হিরো, ২x২ বেন্টো ফিচার গ্রিড ও হাই-কনট্রাস্ট চেকআউট।',
    header: 'dark-minimal',
  },
  'lp-05': {
    arch: 'boutique-editorial',
    label: 'Boutique Editorial',
    description: 'ওয়ার্ম ক্রিম ব্যাকগ্রাউন্ড, আর্চ-ফ্রেম ইমেজ ও সেরিফ এডিটোরিয়াল ডিজাইন।',
    header: 'centered-editorial',
  },
};

export function getLayoutRecipe(templateId?: string): TemplateLayoutRecipe {
  if (templateId && TEMPLATE_RECIPES[templateId]) {
    return TEMPLATE_RECIPES[templateId];
  }
  return TEMPLATE_RECIPES['lp-01'];
}
