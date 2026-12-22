export const PACKS=['core','nature','animals','basin','snowfall','night','giants'];
export async function loadPacks(read){return Promise.all(PACKS.map(read))}
