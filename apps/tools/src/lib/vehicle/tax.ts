/**
 * Yearly tax on a privately registered vehicle in fiscal year 2083/84, from
 * Schedule 2 of each province's Finance Act, 2083 (.arch/0008). A band is
 * [upper limit, rupees]: the limit is included ("up to"), Infinity is "all
 * above". Petrol and diesel go by engine cc; electric by motor power in
 * watts, except in Madhesh, which taxes an electric vehicle by its price.
 */

export const FISCAL_YEAR = "2083/84";

export type Province = "koshi" | "madhesh" | "bagmati" | "gandaki" | "lumbini" | "karnali" | "sudurpashchim";
export type Kind = "bike" | "car";
type Bands = [number, number][];

export interface ProvinceTax {
  bike: Bands; // cc
  car: Bands; // cc
  evBike: Bands; // watts, or rupees of price in Madhesh
  evCar: Bands;
  evBy: "watts" | "price";
  /** Share taken off a private electric vehicle's tax. */
  evDiscount: number;
  /** Where the Act was published. */
  source: string;
}

const CAR_COMMON: Bands = [[1000, 22000], [1500, 25000], [2000, 27000], [2500, 37000], [3000, 50000]];
const KARNALI_EV: Bands = [[500, 1000], [1000, 1500], [1500, 2000], [3000, 3000], [10_000, 5000], [20_000, 7000], [50_000, 10000], [150_000, 15000], [200_000, 20000], [Infinity, 30000]];

export const VEHICLE_TAX: Record<Province, ProvinceTax> = {
  koshi: {
    bike: [[125, 3100], [150, 5100], [200, 6500], [250, 8000], [400, 11000], [Infinity, 20000]],
    car: [[1000, 23000], [1500, 25000], [2000, 32000], [2500, 38000], [3000, 46000], [3500, 63000], [Infinity, 70000]],
    evBike: [[350, 1800], [1000, 2000], [1500, 2500], [2000, 3000], [Infinity, 4000]],
    evCar: [[50_000, 7000], [125_000, 15000], [200_000, 20000], [Infinity, 30000]],
    evBy: "watts", evDiscount: 0,
    source: "https://moeap.koshi.gov.np/content/327/koshi-province-economic-act--2083/",
  },
  madhesh: {
    bike: [[125, 3000], [160, 5000], [250, 6500], [400, 11000], [Infinity, 20000]],
    car: [...CAR_COMMON, [Infinity, 60000]],
    evBike: [[250_000, 2000], [350_000, 3000], [Infinity, 5000]],
    evCar: [[3_000_000, 11000], [5_000_000, 15000], [10_000_000, 25000], [Infinity, 40000]],
    evBy: "price", evDiscount: 0,
    source: "https://mof.madhesh.gov.np/content/85/madhesh-province-economic-act--2083/",
  },
  bagmati: {
    bike: [[125, 3000], [150, 5000], [225, 6500], [400, 12000], [650, 25000], [Infinity, 35000]],
    car: [...CAR_COMMON, [3500, 65000], [Infinity, 70000]],
    evBike: [[50, 1000], [350, 1500], [1000, 2000], [1500, 2500], [Infinity, 3000]],
    evCar: [[50_000, 6500], [125_000, 15000], [200_000, 20000], [Infinity, 30000]],
    evBy: "watts", evDiscount: 0,
    source: "https://moeap.bagamati.gov.np/content/13440/state-economic-bill--2083/",
  },
  gandaki: {
    bike: [[125, 3000], [150, 5000], [225, 6500], [400, 11000], [650, 20000], [Infinity, 30000]],
    car: [...CAR_COMMON, [3500, 60000], [Infinity, 65000]],
    evBike: [[50, 1000], [350, 1500], [1000, 2000], [1500, 2500], [Infinity, 3000]],
    evCar: [[50_000, 12000], [100_000, 17000], [150_000, 22000], [200_000, 27000], [Infinity, 32000]],
    evBy: "watts", evDiscount: 0,
    source: "https://mof.gandaki.gov.np/list/act-rules/economic-act-2083",
  },
  lumbini: {
    bike: [[125, 3000], [150, 5000], [225, 6500], [400, 11000], [650, 20000], [Infinity, 30000]],
    car: [...CAR_COMMON, [3500, 60000], [Infinity, 65000]],
    evBike: [[500, 0], [1000, 2500], [1500, 3000], [Infinity, 3500]],
    evCar: [[50_000, 11000], [125_000, 17000], [225_000, 22000], [Infinity, 35000]],
    evBy: "watts", evDiscount: 0.2,
    source: "https://moeap.lumbini.gov.np/publications/155",
  },
  karnali: {
    bike: [[125, 2700], [150, 4300], [250, 5500], [400, 10000], [650, 16000], [Infinity, 20000]],
    car: [[1000, 21000], [1500, 23000], [2000, 26000], [2500, 35000], [3000, 40000], [3500, 56000], [Infinity, 62000]],
    evBike: KARNALI_EV,
    evCar: KARNALI_EV,
    evBy: "watts", evDiscount: 0,
    source: "https://moeap.karnali.gov.np/content/22/karnali-province-economic-act--2083/",
  },
  sudurpashchim: {
    bike: [[125, 3000], [150, 5000], [250, 6500], [400, 11000], [650, 20000], [Infinity, 30000]],
    car: [...CAR_COMMON, [3500, 65000], [Infinity, 70000]],
    evBike: [[50, 500], [350, 1000], [1000, 1700], [1500, 2500], [Infinity, 3500]],
    evCar: [[50_000, 12000], [125_000, 18000], [200_000, 24000], [Infinity, 35000]],
    evBy: "watts", evDiscount: 0,
    source: "https://moial.sudurpashchim.gov.np/content/265/far-west-province-economic-act--2083/",
  },
};

export const PROVINCES = Object.keys(VEHICLE_TAX) as Province[];

const bandFor = (bands: Bands, value: number) => bands.find(([upTo]) => value <= upTo)![1];

/** A petrol or diesel vehicle's yearly tax, by engine cc. */
export function fuelTax(province: Province, kind: Kind, cc: number): number {
  return bandFor(VEHICLE_TAX[province][kind], cc);
}

/** An electric vehicle's yearly tax: by watts, or by price in Madhesh. */
export function evTax(province: Province, kind: Kind, value: number): number {
  const p = VEHICLE_TAX[province];
  return bandFor(kind === "bike" ? p.evBike : p.evCar, value) * (1 - p.evDiscount);
}
