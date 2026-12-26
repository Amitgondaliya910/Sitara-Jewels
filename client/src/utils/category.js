export function normalizeCategoryLabel(category) {
    return String(category ?? "").trim().replace(/\s+/g, " ");
}

export function normalizeCategoryKey(category) {
    return normalizeCategoryLabel(category).toLowerCase();
}

export function getUniqueCategories(products, { excludeAll = false } = {}) {
    const categoryMap = new Map();

    for (const product of products ?? []) {
        const label = normalizeCategoryLabel(product?.category);
        const key = label.toLowerCase();

        if (!key) continue;
        if (excludeAll && key === "all") continue;

        if (!categoryMap.has(key)) {
            categoryMap.set(key, label);
        } else {
            const existing = categoryMap.get(key);
            if (
                existing === existing.toLowerCase() &&
                label !== label.toLowerCase()
            ) {
                categoryMap.set(key, label);
            }
        }
    }

    return Array.from(categoryMap.values());
}

export function resolveExistingCategory(inputCategory, existingCategories) {
    const cleaned = normalizeCategoryLabel(inputCategory);
    if (!cleaned) return "";

    const cleanedKey = cleaned.toLowerCase();
    const match = (existingCategories ?? []).find(
        (cat) => normalizeCategoryKey(cat) === cleanedKey
    );

    return match ? normalizeCategoryLabel(match) : cleaned;
}
