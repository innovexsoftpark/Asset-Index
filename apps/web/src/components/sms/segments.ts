// Same rules as the API's App\Sms\SegmentCounter, so the counter under the
// text box matches what the server will charge. The server count is final.

import { useMemo } from "react";

const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXTENDED = "^{}\\[~]|€\f";

export interface SegmentInfo {
  encoding: "gsm" | "unicode";
  characters: number;
  units: number;
  segments: number;
  per_segment: number;
  remaining: number;
}

export function countSegments(text: string): SegmentInfo {
  const chars = Array.from(text);
  let gsm = true;
  let units = 0;
  for (const c of chars) {
    if (GSM_BASIC.includes(c)) units += 1;
    else if (GSM_EXTENDED.includes(c)) units += 2;
    else {
      gsm = false;
      break;
    }
  }
  if (!gsm) {
    units = chars.reduce((n, c) => n + ((c.codePointAt(0) ?? 0) > 0xffff ? 2 : 1), 0);
  }
  const [single, multi] = gsm ? [160, 153] : [70, 67];
  let segments: number;
  let per: number;
  if (units === 0) {
    segments = 0;
    per = single;
  } else if (units <= single) {
    segments = 1;
    per = single;
  } else {
    segments = Math.ceil(units / multi);
    per = multi;
  }
  return {
    encoding: gsm ? "gsm" : "unicode",
    characters: chars.length,
    units,
    segments,
    per_segment: per,
    remaining: segments === 0 ? single : segments * per - units,
  };
}

export function useSegments(text: string) {
  return useMemo(() => countSegments(text), [text]);
}
