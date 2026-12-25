import { AiAutofillData, MerchantQuickInputs } from './AiAutofillModal';

export interface ProductFormFields {
  title: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  brand: string;
  condition: string;
  discountedPrice: string;
  originalPrice: string;
  stock: string;
  sku: string;
  weight: string;
  unit?: string;
  [key: string]: string | boolean | undefined;
}

export interface SpecGroup {
  group: string;
  entries: Array<{ name: string; value: string }>;
}

export function mergeAiAutofillIntoForm<T extends ProductFormFields>(params: {
  aiData: AiAutofillData;
  quickInputs?: MerchantQuickInputs;
  overwriteExisting: boolean;
  currentFormData: T;
  currentFeatures: string[];
  currentSpecifications: SpecGroup[];
}): {
  nextFormData: T;
  nextFeatures: string[];
  nextSpecifications: SpecGroup[];
} {
  const {
    aiData,
    quickInputs,
    overwriteExisting,
    currentFormData,
    currentFeatures,
    currentSpecifications,
  } = params;

  const isBlankForm =
    !currentFormData.title.trim() &&
    !currentFormData.shortDescription.trim() &&
    !currentFormData.description.trim();

  const nextFormData = { ...currentFormData };

  if (aiData.title && (overwriteExisting || !nextFormData.title.trim())) {
    nextFormData.title = aiData.title;
  }
  if (
    aiData.shortDescription &&
    (overwriteExisting || !nextFormData.shortDescription.trim())
  ) {
    nextFormData.shortDescription = aiData.shortDescription;
  }
  if (
    aiData.description &&
    (overwriteExisting || !nextFormData.description.trim())
  ) {
    nextFormData.description = aiData.description;
  }
  if (aiData.brand && (overwriteExisting || !nextFormData.brand.trim())) {
    nextFormData.brand = aiData.brand;
  }

  const chosenCategoryId = quickInputs?.categoryId?.trim() || aiData.suggestedCategoryId || '';
  if (chosenCategoryId && (overwriteExisting || !nextFormData.categoryId.trim())) {
    nextFormData.categoryId = chosenCategoryId;
  }

  if (aiData.condition && (overwriteExisting || isBlankForm || !nextFormData.condition)) {
    nextFormData.condition = aiData.condition;
  }

  // Auto-fill unit and weight from AI if extracted
  if (aiData.unit && (overwriteExisting || !String(nextFormData.unit || '').trim() || nextFormData.unit === 'pc')) {
    nextFormData.unit = aiData.unit;
  }
  if (aiData.weight && (overwriteExisting || !nextFormData.weight.trim())) {
    nextFormData.weight = aiData.weight;
  }

  // Merchant-entered quick inputs (pricing, stock, SKU, weight)
  if (quickInputs) {
    if (
      quickInputs.discountedPrice.trim() &&
      (overwriteExisting || !nextFormData.discountedPrice.trim())
    ) {
      nextFormData.discountedPrice = quickInputs.discountedPrice.trim();
    }
    if (
      quickInputs.originalPrice.trim() &&
      (overwriteExisting || !nextFormData.originalPrice.trim())
    ) {
      nextFormData.originalPrice = quickInputs.originalPrice.trim();
    }
    if (quickInputs.stock.trim() && (overwriteExisting || !nextFormData.stock.trim())) {
      nextFormData.stock = quickInputs.stock.trim();
    }
    if (quickInputs.sku.trim() && (overwriteExisting || !nextFormData.sku.trim())) {
      nextFormData.sku = quickInputs.sku.trim();
    }
    if (quickInputs.weight.trim() && (overwriteExisting || !nextFormData.weight.trim())) {
      nextFormData.weight = quickInputs.weight.trim();
    }
  }

  // Ensure minimum stock (1) if still blank
  if (!nextFormData.stock.trim()) {
    nextFormData.stock = '1';
  }

  // Features (Quick Overview)
  const existingNonEmptyFeatures = currentFeatures.filter((f) => f.trim() !== '');
  let nextFeatures: string[];
  if (overwriteExisting || existingNonEmptyFeatures.length === 0) {
    nextFeatures = aiData.features.length > 0 ? [...aiData.features] : [''];
  } else {
    const existingSet = new Set(existingNonEmptyFeatures.map((f) => f.toLowerCase()));
    const additions = aiData.features.filter((f) => !existingSet.has(f.toLowerCase()));
    nextFeatures = [...existingNonEmptyFeatures, ...additions];
    if (nextFeatures.length === 0) nextFeatures = [''];
  }

  // Dynamic Specifications
  const existingNonEmptySpecs = currentSpecifications.filter(
    (g) => g.group.trim() !== '' || g.entries.some((e) => e.name.trim() !== '' || e.value.trim() !== '')
  );
  let nextSpecifications: SpecGroup[];
  if (overwriteExisting || existingNonEmptySpecs.length === 0) {
    nextSpecifications = aiData.specifications.map((g) => ({
      group: g.group,
      entries: g.entries.map((e) => ({ name: e.name, value: e.value })),
    }));
  } else {
    const existingGroups = new Set(existingNonEmptySpecs.map((g) => g.group.trim().toLowerCase()));
    const newGroups = aiData.specifications
      .filter((g) => !existingGroups.has(g.group.trim().toLowerCase()))
      .map((g) => ({
        group: g.group,
        entries: g.entries.map((e) => ({ name: e.name, value: e.value })),
      }));
    nextSpecifications = [...existingNonEmptySpecs, ...newGroups];
  }

  return {
    nextFormData,
    nextFeatures,
    nextSpecifications,
  };
}
