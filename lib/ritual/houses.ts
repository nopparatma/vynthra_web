import { HOUSE_COUNT } from './constants';

export const HOUSE_SHORT: readonly string[] = [
  'วาสนา', 'การเงิน', 'บ้านเรือน', 'ญาติมิตร', 'บุตรบริวาร', 'อุปสรรค',
  'ความรัก', 'สุขภาพ', 'ความสุข', 'การงาน', 'ชื่อเสียง', 'ภาพรวม',
];

export const TOPICS: readonly { label: string; house: number }[] = [
  { label: 'ความรัก', house: 6 },
  { label: 'การเงิน', house: 1 },
  { label: 'การงาน', house: 9 },
  { label: 'สุขภาพ', house: 7 },
  { label: 'ครอบครัว', house: 3 },
  { label: 'ภาพรวม', house: 11 },
];

export function revealOrder(focus: number | null): number[] {
  const all = Array.from({ length: HOUSE_COUNT }, (_, i) => i);
  return focus === null ? all : [focus, ...all.filter((i) => i !== focus)];
}

export const HOUSE_ABOUT: readonly string[] = [
  'พื้นดวงและโชคชะตาโดยรวมของคุณ',
  'เรื่องเงินและทรัพย์สิน',
  'บ้าน ที่อยู่ และความมั่นคง',
  'คนในครอบครัวและเพื่อนฝูง',
  'ลูกและคนในความดูแล',
  'สิ่งที่ขวางทางและคนที่ไม่หวังดี',
  'เรื่องความรักและคนเคียงข้าง',
  'สุขภาพและสิ่งที่ควรระวัง',
  'ความสุขและสิ่งที่จะสมหวัง',
  'หน้าที่การงานและอาชีพ',
  'โชคลาภ ตำแหน่ง และชื่อเสียง',
  'ภาพรวมของคำทำนายทั้งหมด',
];

export function parseHouseNumber(raw: string): number | null {
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= HOUSE_COUNT ? n - 1 : null;
}

const READING_PATH = /^\/houses\/reading\/([^/]+)\/?$/;

export function readingHouseFromPath(pathname: string): { onRoute: boolean; index: number | null } {
  const match = READING_PATH.exec(pathname);
  if (!match) return { onRoute: false, index: null };
  return { onRoute: true, index: parseHouseNumber(match[1]) };
}
