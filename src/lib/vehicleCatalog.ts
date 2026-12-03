export const KSA_BANKS: string[] = [
  "Al Rajhi Bank",
  "Alinma Bank",
  "Arab National Bank (ANB)",
  "Bank Albilad",
  "Bank AlJazira",
  "Bank Muscat",
  "Bank of China",
  "Bank of Jordan",
  "Banque Saudi Fransi (BSF)",
  "BNP Paribas",
  "Commercial Bank of Iraq",
  "D360 Bank",
  "Deutsche Bank",
  "Emirates NBD",
  "First Abu Dhabi Bank (FAB)",
  "Gulf International Bank (GIB)",
  "Industrial and Commercial Bank of China (ICBC)",
  "JPMorgan Chase Bank",
  "MUFG Bank",
  "National Bank of Bahrain (NBB)",
  "National Bank of Egypt",
  "National Bank of Kuwait (NBK)",
  "National Bank of Pakistan (NBP)",
  "Qatar National Bank (QNB)",
  "Riyad Bank",
  "Saudi Awwal Bank (SAB)",
  "Saudi Investment Bank (SAIB)",
  "Saudi National Bank (SNB)",
  "Sohar International",
  "Standard Chartered Bank",
  "STC Bank",
  "T.C. Ziraat Bankasi",
  "UBS / Credit Suisse",
  "Vision Bank",
];

export const KSA_FINANCE_COMPANIES: string[] = [
  "Abdul Latif Jameel United Finance",
  "Ajil Financial Services",
  "Al-Amthal Financing",
  "Al Yusr Leasing and Financing",
  "Bidaya Home Finance",
  "Emkan Finance",
  "Gulf Finance Company",
  "Ijarah Finance",
  "Morabaha Marina Financing",
  "Nayifat Finance",
  "ORIX Saudi Leasing",
  "Quara Finance",
  "Raya Financing",
  "Saudi Finance Company",
  "Taajeer Finance",
  "Tamweel Al Oula",
  "Tawkelat Financing",
  "Tayseer Arabian Company",
  "United Financial Services (Tas'heel)",
];

export const VEHICLE_BRAND_CATALOG: Record<string, string[]> = {
  Toyota: [
    "Hilux",
    "Camry",
    "Corolla",
    "Hiace",
    "Land Cruiser",
    "Prado",
    "Fortuner",
    "Innova",
    "RAV4",
    "Yaris",
    "Coaster",
    "Dyna",
    "Urban Cruiser",
    "Veloz",
  ],
  Hyundai: [
    "Accent",
    "Elantra",
    "Sonata",
    "Tucson",
    "Santa Fe",
    "Staria",
    "H1",
    "Creta",
    "Stargazer",
    "Porter",
    "Mighty",
    "HD65",
    "HD72",
    "County",
  ],
  Isuzu: ["D-Max", "MU-X", "NHR", "NLR", "NPR", "NQR", "FRR", "FTR", "FVR", "GVR"],
  Nissan: ["Sunny", "Altima", "Patrol", "X-Trail", "Kicks", "Navara", "Urvan", "Civilian"],
  Mitsubishi: ["L200", "Attrage", "ASX", "Outlander", "Montero Sport", "Pajero", "Canter", "Fuso Fighter", "Rosa"],
  Ford: ["Ranger", "Territory", "Taurus", "Explorer", "Expedition", "F-150", "Transit"],
  GMC: ["Sierra", "Yukon", "Acadia", "Terrain", "Savana"],
  Chevrolet: ["Tahoe", "Suburban", "Silverado", "Captiva", "Malibu", "Groove", "Express"],
  Kia: ["Pegas", "Cerato", "K5", "Sportage", "Sorento", "Carnival", "K2700", "K4000"],
  Honda: ["City", "Civic", "Accord", "CR-V", "HR-V", "Pilot"],
  Suzuki: ["Dzire", "Swift", "Ciaz", "Ertiga", "Jimny", "Vitara", "Carry"],
  "Mercedes-Benz": ["Actros", "Atego", "Axor", "Sprinter", "Vito", "V-Class", "E-Class", "S-Class"],
  Hino: ["300 Series", "500 Series", "700 Series"],
  Volvo: ["FH", "FM", "FMX", "FE"],
  MAN: ["TGS", "TGX", "TGM", "TGL"],
  Changan: ["Alsvin", "Eado", "CS35 Plus", "CS75 Plus", "CS95", "Hunter"],
  Geely: ["Emgrand", "Coolray", "Starray", "Monjaro", "Tugella"],
  MG: ["MG5", "MG6", "ZS", "HS", "RX5", "RX8", "T60"],
  Renault: ["Duster", "Koleos", "Megane", "Master", "Express"],
  Volkswagen: ["Jetta", "Passat", "Tiguan", "Teramont", "Amarok", "Crafter"],
};

export type CatalogVehicle = {
  id: string;
  make?: string;
  name: string;
  model: string;
  vehiclePhotoId: string | null;
  photoIds?: string[];
};

function norm(value: string | undefined | null): string {
  return (value ?? "").trim().toLowerCase();
}

export function getBrandOptions(existingVehicles: CatalogVehicle[]): string[] {
  const map = new Map<string, string>();
  for (const brand of Object.keys(VEHICLE_BRAND_CATALOG)) {
    map.set(norm(brand), brand);
  }
  for (const vehicle of existingVehicles) {
    const brand = vehicle.make?.trim();
    if (brand && !map.has(norm(brand))) {
      map.set(norm(brand), brand);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

export function getVehicleNameOptions(brand: string, existingVehicles: CatalogVehicle[]): string[] {
  const targetBrand = norm(brand);
  if (!targetBrand) return [];

  const map = new Map<string, string>();

  const catalogKey = Object.keys(VEHICLE_BRAND_CATALOG).find((key) => norm(key) === targetBrand);
  if (catalogKey) {
    for (const model of VEHICLE_BRAND_CATALOG[catalogKey]) {
      map.set(norm(model), model);
    }
  }

  for (const vehicle of existingVehicles) {
    if (norm(vehicle.make) !== targetBrand) continue;
    const rawName = vehicle.name?.trim();
    if (rawName) {
      // If stored name starts with the brand prefix (e.g. "Toyota Hilux"), strip the prefix for clean dropdown options
      const stripped =
        norm(rawName).startsWith(`${targetBrand} `) ? rawName.slice(brand.trim().length).trim() : rawName;
      if (stripped && !map.has(norm(stripped))) {
        map.set(norm(stripped), stripped);
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

export function findMatchingVehiclePhotos(
  existingVehicles: CatalogVehicle[],
  criteria: { make: string; name: string; model: string; excludeId?: string | null },
): { vehiclePhotoId: string | null; photoIds: string[]; matchedLabel: string } | null {
  const targetMake = norm(criteria.make);
  const targetName = norm(criteria.name);
  const targetModel = norm(criteria.model);
  if (!targetName && !targetModel) return null;

  const withPhotos = existingVehicles.filter(
    (v) =>
      v.id !== criteria.excludeId &&
      (Boolean(v.vehiclePhotoId) || (v.photoIds?.length ?? 0) > 0),
  );
  if (withPhotos.length === 0) return null;

  const sameMake = (v: CatalogVehicle) => !targetMake || norm(v.make) === targetMake;
  const sameName = (v: CatalogVehicle) => {
    if (!targetName) return false;
    const vName = norm(v.name);
    const fullTarget = targetMake ? `${targetMake} ${targetName}` : targetName;
    return vName === targetName || vName === fullTarget || (targetMake && vName === `${targetMake} ${targetName}`);
  };
  const sameModel = (v: CatalogVehicle) => Boolean(targetModel) && norm(v.model) === targetModel;

  const match =
    // 1. Exact match: same brand + same vehicle name + same model
    (targetModel
      ? withPhotos.find((v) => sameMake(v) && sameName(v) && sameModel(v))
      : undefined) ??
    // 2. Same brand + same vehicle name
    withPhotos.find((v) => sameMake(v) && sameName(v)) ??
    // 3. Same brand + same model
    (targetModel ? withPhotos.find((v) => sameMake(v) && sameModel(v)) : undefined) ??
    // 4. Fallback: same vehicle name across any brand
    withPhotos.find((v) => sameName(v));

  if (!match) return null;

  const label = [match.make, match.name, match.model].filter(Boolean).join(" ").trim();
  return {
    vehiclePhotoId: match.vehiclePhotoId ?? null,
    photoIds: match.photoIds ?? [],
    matchedLabel: label || match.name,
  };
}
