// Policy approved in MIXPANEL_TRACKING_PLAN.md. Missing/invalid location fails closed.
const optInCountries = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES",
  "SE", "IS", "LI", "NO", "GB", "CH",
]);

export function requiresAnalyticsConsent(country?: string | null, subdivision?: string | null): boolean {
  const code = country?.trim().toUpperCase();
  const countries = new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" "));
  if (!code || !countries.has(code)) return true;
  if (optInCountries.has(code)) return true;
  if (code !== "US") return false;
  const state = subdivision?.trim().toUpperCase().replace(/^US-/, "");
  const states = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI".split(" "));
  return !state || !states.has(state) || state === "CA";
}

export function analyticsConsentPolicy(headers: Headers, env: Record<string, string | undefined>) {
  // VPS operators must configure headers overwritten by their trusted reverse proxy.
  const countryHeader = env.VERCEL === "1" ? "x-vercel-ip-country" : env.ANALYTICS_GEO_COUNTRY_HEADER;
  const regionHeader = env.VERCEL === "1" ? "x-vercel-ip-country-region" : env.ANALYTICS_GEO_REGION_HEADER;
  return { requires_consent: requiresAnalyticsConsent(
    countryHeader ? headers.get(countryHeader) : null,
    regionHeader ? headers.get(regionHeader) : null,
  ) };
}
