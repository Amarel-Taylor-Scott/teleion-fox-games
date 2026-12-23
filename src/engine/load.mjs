export const PACKS=['core','nature','animals','basin','snowfall','night','giants','blocks','party','craft','more'] /* ui */; // blocks
export async function loadPacks(read){return Promise.all(PACKS.map(read))}
