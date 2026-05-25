import type { PlanetName } from "@/types/planet";

export interface DescriptionItem {
  label: string;
  value: string;
}

export const descriptions: Record<PlanetName, DescriptionItem[]> = {
  Sun: [
    { label: "名称", value: "太阳" },
    { label: "直径", value: "1,392,000km" },
  ],
  Mercury: [
    { label: "名称", value: "水星" },
    { label: "直径", value: "4,879km" },
    { label: "自转周期", value: "1,407.6hours" },
    { label: "转轴倾角", value: "0.034deg" },
    { label: "与太阳距离", value: "57.9e6km" },
    { label: "公转周期", value: "88.0days" },
    { label: "轨道倾角", value: "7.0deg" },
  ],
  Venus: [
    { label: "名称", value: "金星" },
    { label: "直径", value: "12,104km" },
    { label: "自转周期", value: "-5,832.5hours" },
    { label: "转轴倾角", value: "177.4deg" },
    { label: "与太阳距离", value: "108.2e6km" },
    { label: "公转周期", value: "224.7days" },
    { label: "轨道倾角", value: "3.4deg" },
  ],
  Earth: [
    { label: "名称", value: "地球" },
    { label: "直径", value: "12,756km" },
    { label: "自转周期", value: "23.9hours" },
    { label: "转轴倾角", value: "23.4deg" },
    { label: "与太阳距离", value: "149.6e6km" },
    { label: "公转周期", value: "365.2days" },
    { label: "轨道倾角", value: "0deg" },
  ],
  Moon: [
    { label: "名称", value: "月球" },
    { label: "直径", value: "3,475km" },
    { label: "自转周期", value: "655.7hours" },
    { label: "转轴倾角", value: "6.7deg" },
    { label: "与地球距离", value: "0.384e6km" },
    { label: "公转周期", value: "27.3days" },
    { label: "轨道倾角", value: "5.1deg" },
  ],
  Mars: [
    { label: "名称", value: "火星" },
    { label: "直径", value: "6,792km" },
    { label: "自转周期", value: "24.6hours" },
    { label: "转轴倾角", value: "25.2deg" },
    { label: "与太阳距离", value: "227.9e6km" },
    { label: "公转周期", value: "687.0days" },
    { label: "轨道倾角", value: "1.9deg" },
  ],
  Jupiter: [
    { label: "名称", value: "木星" },
    { label: "直径", value: "142,984km" },
    { label: "自转周期", value: "9.9hours" },
    { label: "转轴倾角", value: "3.1deg" },
    { label: "与太阳距离", value: "778.6e6km" },
    { label: "公转周期", value: "4,331days" },
    { label: "轨道倾角", value: "1.3deg" },
  ],
  Saturn: [
    { label: "名称", value: "土星" },
    { label: "直径", value: "120,536km" },
    { label: "自转周期", value: "10.7hours" },
    { label: "转轴倾角", value: "26.7deg" },
    { label: "与太阳距离", value: "1,433.5e6km" },
    { label: "公转周期", value: "10,747days" },
    { label: "轨道倾角", value: "2.5deg" },
  ],
  Uranus: [
    { label: "名称", value: "天王星" },
    { label: "直径", value: "51,118km" },
    { label: "自转周期", value: "-17.2hours" },
    { label: "转轴倾角", value: "97.8deg" },
    { label: "与太阳距离", value: "2,872.5e6km" },
    { label: "公转周期", value: "30,589days" },
    { label: "轨道倾角", value: "0.8deg" },
  ],
  Neptune: [
    { label: "名称", value: "海王星" },
    { label: "直径", value: "49,528km" },
    { label: "自转周期", value: "16.1hours" },
    { label: "转轴倾角", value: "28.3deg" },
    { label: "与太阳距离", value: "4,495.1e6km" },
    { label: "公转周期", value: "59,800days" },
    { label: "轨道倾角", value: "1.8deg" },
  ],
  Pluto: [
    { label: "名称", value: "冥王星" },
    { label: "直径", value: "2,370km" },
    { label: "自转周期", value: "-153.3hours" },
    { label: "转轴倾角", value: "122.5deg" },
    { label: "与太阳距离", value: "5,906.4e6km" },
    { label: "公转周期", value: "90,560days" },
    { label: "轨道倾角", value: "17.2deg" },
  ],
};
