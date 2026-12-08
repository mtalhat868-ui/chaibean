// =================================================================================================
// ChaiBean Artisan Image Placeholders & Resilient Fallback Engine
// Provides self-contained, zero-network SVG data URIs for all menu items, hero drinks,
// cafe interiors, and avatars. Guarantees that pictures ALWAYS render even when offline
// or when remote CDNs (e.g. Unsplash) are slow or blocked.
// =================================================================================================
import { resolveMediaUrl } from "./mediaUrl";

function createSvgDataUri(svgContent) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent.trim())}`;
}

// 1. Coffee / Espresso / Latte placeholder
export const COFFEE_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1F130B"/>
      <stop offset="50%" stop-color="#2D1B10"/>
      <stop offset="100%" stop-color="#140A05"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#D4A24A" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#D4A24A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cup" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5EFE6"/>
      <stop offset="100%" stop-color="#D9C7B2"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#F2D8A7"/>
      <stop offset="50%" stop-color="#D4A24A"/>
      <stop offset="100%" stop-color="#9E6F28"/>
    </linearGradient>
    <linearGradient id="crema" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#C88A42"/>
      <stop offset="50%" stop-color="#7B4219"/>
      <stop offset="100%" stop-color="#45200C"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#bg)"/>
  <circle cx="400" cy="250" r="220" fill="url(#glow)"/>
  
  <!-- Subtle decorative ring -->
  <circle cx="400" cy="250" r="180" fill="none" stroke="url(#gold)" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.4"/>
  
  <!-- Saucer -->
  <ellipse cx="400" cy="340" rx="140" ry="32" fill="#E8DDD0" opacity="0.9"/>
  <ellipse cx="400" cy="338" rx="110" ry="24" fill="#D4C2AF"/>
  <ellipse cx="400" cy="336" rx="80" ry="16" fill="#BFAB95"/>

  <!-- Cup body -->
  <path d="M310 210 C310 310, 340 330, 400 330 C460 330, 490 310, 490 210 Z" fill="url(#cup)"/>
  
  <!-- Cup handle -->
  <path d="M485 225 C525 225, 525 285, 480 295" fill="none" stroke="url(#cup)" stroke-width="16" stroke-linecap="round"/>
  
  <!-- Cup Rim & Crema -->
  <ellipse cx="400" cy="210" rx="90" ry="26" fill="#FAF6F0" stroke="url(#gold)" stroke-width="2"/>
  <ellipse cx="400" cy="210" rx="82" ry="21" fill="url(#crema)"/>
  
  <!-- Latte Art Microfoam Heart -->
  <path d="M400 218 C392 210, 375 204, 380 196 C386 186, 400 195, 400 201 C400 195, 414 186, 420 196 C425 204, 408 210, 400 218 Z" fill="#FFF8EE" opacity="0.95"/>
  <ellipse cx="400" cy="221" rx="4" ry="2" fill="#FFF8EE" opacity="0.8"/>

  <!-- Rising steam -->
  <path d="M380 170 C370 145, 395 130, 385 105" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity="0.25"/>
  <path d="M405 165 C395 140, 420 120, 410 95" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" opacity="0.35"/>
  <path d="M425 172 C415 150, 435 135, 430 112" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" opacity="0.2"/>

  <!-- Typography badge -->
  <text x="400" y="420" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="600" fill="#EADBC8" letter-spacing="3">CHAIBEAN ARTISAN BREW</text>
  <text x="400" y="445" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#C4956A" letter-spacing="4">SINGLE-ORIGIN 9-BAR EXTRACTION</text>
</svg>
`);

// 2. Chai / Doodh Patti / Kadak Chai placeholder (earthen kulhad & cardamom)
export const CHAI_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="chaiBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#24130A"/>
      <stop offset="50%" stop-color="#341A0E"/>
      <stop offset="100%" stop-color="#180A04"/>
    </linearGradient>
    <radialGradient id="chaiGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E89E43" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#E89E43" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="kulhad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#C27344"/>
      <stop offset="40%" stop-color="#9C4F26"/>
      <stop offset="100%" stop-color="#6E3114"/>
    </linearGradient>
    <linearGradient id="tea" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E5AA6A"/>
      <stop offset="50%" stop-color="#C8823B"/>
      <stop offset="100%" stop-color="#9A561E"/>
    </linearGradient>
    <linearGradient id="chaiGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FBE7C6"/>
      <stop offset="50%" stop-color="#E0A656"/>
      <stop offset="100%" stop-color="#A56A24"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#chaiBg)"/>
  <circle cx="400" cy="250" r="220" fill="url(#chaiGlow)"/>
  
  <circle cx="400" cy="250" r="180" fill="none" stroke="url(#chaiGold)" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.35"/>

  <!-- Earthen Saucer / Coaster -->
  <ellipse cx="400" cy="345" rx="125" ry="26" fill="#582710" opacity="0.8"/>
  <ellipse cx="400" cy="342" rx="105" ry="20" fill="#7C3B1A"/>

  <!-- Authentic Kulhad Shape -->
  <path d="M335 180 L350 325 C352 335, 448 335, 450 325 L465 180 Z" fill="url(#kulhad)"/>
  
  <!-- Kulhad Texture Rings -->
  <path d="M342 225 Q400 238 458 225" fill="none" stroke="#7C3817" stroke-width="2.5" opacity="0.6"/>
  <path d="M346 265 Q400 276 454 265" fill="none" stroke="#7C3817" stroke-width="2.5" opacity="0.6"/>

  <!-- Kulhad Rim & Chai -->
  <ellipse cx="400" cy="180" rx="66" ry="18" fill="#B05E32" stroke="url(#chaiGold)" stroke-width="2"/>
  <ellipse cx="400" cy="180" rx="60" ry="15" fill="url(#tea)"/>
  
  <!-- Chai Froth & Cardamom Pod -->
  <ellipse cx="400" cy="180" rx="52" ry="12" fill="#E6BA85" opacity="0.5"/>
  <ellipse cx="388" cy="178" rx="8" ry="4" fill="#546E3A" transform="rotate(-15 388 178)"/>
  <circle cx="415" cy="181" r="2.5" fill="#3D2010"/>

  <!-- Fragrant Chai Steam Aromatics -->
  <path d="M375 140 C360 110, 395 90, 380 65" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity="0.3"/>
  <path d="M405 135 C390 105, 425 80, 410 50" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" opacity="0.4"/>
  <path d="M428 142 C415 115, 442 95, 432 70" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" opacity="0.25"/>

  <!-- Typography badge -->
  <text x="400" y="420" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="600" fill="#F4E3D0" letter-spacing="3">HERITAGE SLOW-SIMMERED CHAI</text>
  <text x="400" y="445" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#E0A656" letter-spacing="4">EARTHEN KULHAD · CARDAMOM & SAFFRON</text>
</svg>
`);

// 3. Kashmiri Pink Chai placeholder
export const KASHMIRI_CHAI_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="kBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#261016"/>
      <stop offset="50%" stop-color="#361720"/>
      <stop offset="100%" stop-color="#180A0E"/>
    </linearGradient>
    <radialGradient id="kGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E88B9E" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#E88B9E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pinkTea" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2A6B7"/>
      <stop offset="50%" stop-color="#DE758A"/>
      <stop offset="100%" stop-color="#B84960"/>
    </linearGradient>
    <linearGradient id="kGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FCE5CE"/>
      <stop offset="50%" stop-color="#E5A66A"/>
      <stop offset="100%" stop-color="#A56A35"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#kBg)"/>
  <circle cx="400" cy="250" r="220" fill="url(#kGlow)"/>
  <circle cx="400" cy="250" r="180" fill="none" stroke="url(#kGold)" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.35"/>

  <!-- Glass / Cup -->
  <path d="M335 180 C335 300, 360 325, 400 325 C440 325, 465 300, 465 180 Z" fill="#2E161D" stroke="url(#kGold)" stroke-width="2"/>
  
  <!-- Pink Liquid -->
  <path d="M340 190 C340 295, 365 318, 400 318 C435 318, 460 295, 460 190 Z" fill="url(#pinkTea)"/>
  <ellipse cx="400" cy="190" rx="60" ry="16" fill="#F8C4D0"/>

  <!-- Crushed Pistachio & Almond Garnish -->
  <circle cx="390" cy="189" r="4" fill="#6B8E23"/>
  <circle cx="408" cy="187" r="3.5" fill="#556B2F"/>
  <circle cx="418" cy="191" r="3" fill="#6B8E23"/>
  <ellipse cx="380" cy="191" rx="5" ry="2.5" fill="#FFF2D6" transform="rotate(20 380 191)"/>
  <ellipse cx="400" cy="192" rx="4.5" ry="2" fill="#FFF2D6" transform="rotate(-10 400 192)"/>

  <!-- Rising Steam -->
  <path d="M390 145 C380 115, 410 95, 400 70" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity="0.35"/>
  <path d="M415 140 C405 110, 430 90, 420 65" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" opacity="0.25"/>

  <!-- Typography -->
  <text x="400" y="420" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="600" fill="#FCE5CE" letter-spacing="3">GULABI NOON CHAI</text>
  <text x="400" y="445" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#E5A66A" letter-spacing="4">CRUSHED PISTACHIOS · SWEET CREAM</text>
</svg>
`);

// 4. Cold Drinks / Cold Coffee / Mojito placeholder
export const COLD_DRINK_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="cdBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0E161C"/>
      <stop offset="50%" stop-color="#142129"/>
      <stop offset="100%" stop-color="#090E12"/>
    </linearGradient>
    <radialGradient id="cdGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#56B4D3" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#56B4D3" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="drinkLiquid" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9E5D2A"/>
      <stop offset="60%" stop-color="#522C12"/>
      <stop offset="100%" stop-color="#2B1407"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#cdBg)"/>
  <circle cx="400" cy="250" r="220" fill="url(#cdGlow)"/>
  
  <!-- Highball Glass Outline -->
  <path d="M350 140 L365 340 C367 350, 433 350, 435 340 L450 140 Z" fill="#1C2E38" opacity="0.6"/>
  <path d="M353 150 L367 335 C368 343, 432 343, 433 335 L447 150 Z" fill="url(#drinkLiquid)"/>
  
  <!-- Floating Ice Cubes -->
  <rect x="375" y="165" width="28" height="28" rx="5" fill="#E8F4F8" opacity="0.75" transform="rotate(12 375 165)"/>
  <rect x="395" y="210" width="30" height="30" rx="5" fill="#E8F4F8" opacity="0.65" transform="rotate(-18 395 210)"/>
  <rect x="370" y="250" width="26" height="26" rx="5" fill="#E8F4F8" opacity="0.6" transform="rotate(8 370 250)"/>

  <!-- Glass Rim -->
  <ellipse cx="400" cy="140" rx="50" ry="12" fill="none" stroke="#9AD4E6" stroke-width="2.5" opacity="0.8"/>
  
  <!-- Straw -->
  <line x1="410" y1="120" x2="435" y2="70" stroke="#E5AA6A" stroke-width="7" stroke-linecap="round"/>

  <!-- Frosted Condensation Droplets -->
  <circle cx="366" cy="200" r="2" fill="#FFF" opacity="0.6"/>
  <circle cx="364" cy="240" r="3" fill="#FFF" opacity="0.6"/>
  <circle cx="434" cy="220" r="2.5" fill="#FFF" opacity="0.6"/>
  <circle cx="431" cy="270" r="2" fill="#FFF" opacity="0.6"/>

  <text x="400" y="420" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="600" fill="#E2F0F7" letter-spacing="3">HANDCRAFTED ICED REFRESHER</text>
  <text x="400" y="445" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#88C4D8" letter-spacing="4">CRYSTAL ICE · SLOW STEEPED</text>
</svg>
`);

// 5. Snacks / Savories / Bakery placeholder
export const SNACK_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="snackBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#211710"/>
      <stop offset="50%" stop-color="#312217"/>
      <stop offset="100%" stop-color="#140D08"/>
    </linearGradient>
    <radialGradient id="snackGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E8A854" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#E8A854" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="crust" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2C179"/>
      <stop offset="50%" stop-color="#D4913B"/>
      <stop offset="100%" stop-color="#8C5217"/>
    </linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2ECE4"/>
      <stop offset="100%" stop-color="#C7B8A7"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#snackBg)"/>
  <circle cx="400" cy="250" r="220" fill="url(#snackGlow)"/>

  <!-- Ceramic Serving Plate -->
  <ellipse cx="400" cy="300" rx="190" ry="50" fill="url(#plate)" stroke="#9A7B5E" stroke-width="2"/>
  <ellipse cx="400" cy="296" rx="160" ry="38" fill="#FAF6F0"/>

  <!-- Golden Samosa / Pastry 1 -->
  <path d="M350 200 L300 290 Q370 300 400 280 Z" fill="url(#crust)" stroke="#7A3D0A" stroke-width="1.5"/>
  <!-- Golden Samosa 2 -->
  <path d="M430 190 L380 285 Q460 295 480 270 Z" fill="url(#crust)" stroke="#7A3D0A" stroke-width="1.5"/>

  <!-- Fresh Garnish Herbs -->
  <circle cx="340" cy="290" r="5" fill="#4D7C0F"/>
  <circle cx="450" cy="280" r="4.5" fill="#4D7C0F"/>
  <ellipse cx="400" cy="285" rx="12" ry="5" fill="#8B2500" opacity="0.8"/>

  <text x="400" y="420" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="22" font-weight="600" fill="#F4EADB" letter-spacing="3">HEARTH SAVORIES & BAKERY</text>
  <text x="400" y="445" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#D4913B" letter-spacing="4">CRISP & FRESHLY BAKED TO ORDER</text>
</svg>
`);

// 6. Cafe Sanctuary / Interior Moodboard placeholder
export const SANCTUARY_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="intBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A0E08"/>
      <stop offset="50%" stop-color="#2E180E"/>
      <stop offset="100%" stop-color="#100703"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="400" cy="120" r="280" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFD685" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#E89E43" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#E89E43" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="500" fill="url(#intBg)"/>
  <circle cx="400" cy="120" r="280" fill="url(#lampGlow)"/>

  <!-- Pendant Lamp -->
  <line x1="400" y1="0" x2="400" y2="80" stroke="#C4956A" stroke-width="2.5"/>
  <path d="M370 110 C370 85, 430 85, 430 110 Z" fill="#C4956A" stroke="#FCE5CE" stroke-width="1.5"/>
  <circle cx="400" cy="115" r="12" fill="#FFF6D6"/>

  <!-- Wooden Table Silhouette -->
  <path d="M120 320 L680 320 L720 500 L80 500 Z" fill="#381D11"/>
  <line x1="100" y1="320" x2="700" y2="320" stroke="#C4956A" stroke-width="3" opacity="0.6"/>

  <!-- Open Book & Cup on Table -->
  <path d="M300 370 Q340 365 370 380 Q340 395 300 390 Z" fill="#EAE0D2"/>
  <path d="M440 370 Q400 365 370 380 Q400 395 440 390 Z" fill="#F4EDE4"/>

  <!-- Cup on table -->
  <ellipse cx="480" cy="370" rx="22" ry="7" fill="#C4956A"/>
  <path d="M465 345 C465 365, 495 365, 495 345 Z" fill="#FAF6F0"/>
  <ellipse cx="480" cy="345" rx="15" ry="4" fill="#663311"/>

  <text x="400" y="440" text-anchor="middle" font-family="'Playfair Display', Georgia, serif" font-size="24" font-weight="600" fill="#F5EFE6" letter-spacing="3">CHAIBEAN SANCTUARY</text>
  <text x="400" y="468" text-anchor="middle" font-family="'Poppins', sans-serif" font-size="12" font-weight="500" fill="#C4956A" letter-spacing="4">OAK TABLES · VINYL JAZZ · WARM HEARTH</text>
</svg>
`);

// 7. Patron / Devotee Avatar placeholder
export const AVATAR_SVG = createSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="avBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3D2114"/>
      <stop offset="100%" stop-color="#1F0E07"/>
    </linearGradient>
    <linearGradient id="avGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5E2C4"/>
      <stop offset="100%" stop-color="#C4956A"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" fill="url(#avBg)"/>
  <circle cx="100" cy="100" r="95" fill="none" stroke="url(#avGold)" stroke-width="3" opacity="0.6"/>
  <!-- Head -->
  <circle cx="100" cy="75" r="34" fill="url(#avGold)"/>
  <!-- Torso -->
  <path d="M35 170 C35 125, 70 120, 100 120 C130 120, 165 125, 165 170 Z" fill="url(#avGold)"/>
</svg>
`);

/**
 * Returns a category or product-tailored resilient SVG fallback data URI.
 */
export function getFallbackImage(categoryOrName = "") {
  const key = String(categoryOrName || "").toLowerCase().trim();
  if (key.includes("kashmiri") || key.includes("pink") || key.includes("noon")) {
    return KASHMIRI_CHAI_SVG;
  }
  if (key.includes("chai") || key.includes("tea") || key.includes("doodh") || key.includes("kadak") || key.includes("masala")) {
    return CHAI_SVG;
  }
  if (key.includes("mojito") || key.includes("cold") || key.includes("iced") || key.includes("drink") || key.includes("juice") || key.includes("frappe")) {
    return COLD_DRINK_SVG;
  }
  if (key.includes("snack") || key.includes("sandwich") || key.includes("samosa") || key.includes("bakery") || key.includes("cake") || key.includes("croissant")) {
    return SNACK_SVG;
  }
  if (key.includes("avatar") || key.includes("patron") || key.includes("user") || key.includes("profile")) {
    return AVATAR_SVG;
  }
  if (key.includes("sanctuary") || key.includes("mood") || key.includes("interior") || key.includes("bench") || key.includes("table")) {
    return SANCTUARY_SVG;
  }
  return COFFEE_SVG;
}

/**
 * Validates and formats image URLs cleanly, allowing data URIs, relative URLs and HTTP(S).
 */
export function getSafeProductImage(item) {
  if (!item) return COFFEE_SVG;
  const raw = typeof item === "string" ? item : item.image || item.url || item.thumb || "";
  if (typeof raw === "string" && raw.trim()) {
    const s = raw.trim();
    if (
      s.startsWith("http://") ||
      s.startsWith("https://") ||
      s.startsWith("data:image/") ||
      s.startsWith("/") ||
      s.startsWith("blob:")
    ) {
      return s;
    }
  }
  const descriptor = typeof item === "object" ? `${item.name || ""} ${item.category || ""}` : raw;
  return getFallbackImage(descriptor);
}

/**
 * Generic onError event handler for <img> elements.
 * Automatically swaps in a thematic SVG placeholder so the image NEVER appears broken.
 */
export function handleImageFallback(e, categoryOrName = "") {
  const target = e.currentTarget;
  if (!target) return;
  const fallback = getFallbackImage(categoryOrName);
  if (target.src !== fallback) {
    target.onerror = null; // Prevent loop
    target.src = fallback;
  }
}

const PRODUCT_IMAGE_FALLBACKS = {
  espresso: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80",
  cappuccino: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=800&q=80",
  "caramel latte": "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
  "iced americano": "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80",
  "doodh patti": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
  "kadak chai": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80",
  "kashmiri chai": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
  "masala chai": "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=800&q=80",
  "mint mojito": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
  "cold coffee": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
  "chicken sandwich": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
  "samosa plate": "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
};

const CATEGORY_FALLBACKS = {
  coffee: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
  chai: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
  "cold drinks": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
  snacks: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
};

export function getProductImage(item) {
  if (item?.image && typeof item.image === "string") {
    const s = item.image.trim();
    if (
      s.startsWith("http://") ||
      s.startsWith("https://") ||
      s.startsWith("data:image/") ||
      s.startsWith("/") ||
      s.startsWith("blob:")
    ) {
      return resolveMediaUrl(s);
    }
  }
  const key = (item?.name || "").toLowerCase().trim();
  if (PRODUCT_IMAGE_FALLBACKS[key]) {
    return PRODUCT_IMAGE_FALLBACKS[key];
  }
  const catKey = (item?.category || "").toLowerCase().trim();
  return CATEGORY_FALLBACKS[catKey] || getFallbackImage(item?.name || item?.category);
}
